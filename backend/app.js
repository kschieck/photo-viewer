// app.js
const express = require("express");
const sqlite3 = require("sqlite3").verbose();
const fs = require("fs");
const path = require("path");
const chokidar = require("chokidar"); // for watching the images directory
const moment = require("moment");
const sharp = require("sharp"); // For creating image thumbnails
const ffmpeg = require("fluent-ffmpeg"); // for creating video thumbnails
const cors = require("cors");

const app = express();
app.use(cors()); // Allow all origins

const PORT = 8080;
const IMAGE_DIR = "/mnt/usb/nas/images"; // Set your image directory here
const THUMBNAIL_DIR = "/mnt/usb/nas/image_thumbnails";
const DATABASE_PATH = "/mnt/usb/nas/imageDatabase.db";
const PUBLIC_DIR = path.join(__dirname, "public");

const FILE_STABILITY_DELAY = 1000; // millis, delay between checks on each pending file

const imageRegex = /\.(jpe?g|png|gif|bmp|webp|tiff|heic|avif)$/i;
const videoRegex = /\.(mp4|mkv|mov|avi|wmv|flv|webm|mpeg|mpg)$/i;

// Ensure the thumbnail directory exists
if (!fs.existsSync(THUMBNAIL_DIR)) {
    fs.mkdirSync(THUMBNAIL_DIR, { recursive: true });
}

function isImage(fileName) {
    return imageRegex.test(fileName);
}

function isVideo(fileName) {
    return videoRegex.test(fileName);
}

// Generate a thumbnail for an image
async function createThumbnail(imagePath, thumbnailPath) {
    const dir = path.dirname(thumbnailPath);

    // Ensure the directory exists
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true }); // Create the directory and all necessary subdirectories
    }

    const fileName = path.basename(imagePath);

    // Generate the thumbnail
    if (isImage(fileName)) {
        return sharp(imagePath)
            .resize({ width: 200, height: 200, fit: "inside" }) // Adjust logic as needed
            .toFile(thumbnailPath)
            .then(() => console.log(`Thumbnail created: ${thumbnailPath}`))
            .catch((err) =>
                console.error(`Error creating thumbnail: ${err.message}`)
            );
    } else if (isVideo(fileName)) {
        new Promise((resolve, reject) => {
            ffmpeg(imagePath)
                .frames(1) // Extract only 1 frame
                .outputOptions([
                    "-vf",
                    "scale='if(gt(iw,ih),200,-1)':'if(gt(iw,ih),-1,200)'", // Resize while maintaining aspect ratio
                    "-q:v",
                    "2", // High-quality output
                    "-pix_fmt",
                    "yuvj420p", // Ensures compatibility with JPEG
                ])
                .output(thumbnailPath) // Ensure the output path is correct and has .jpg or .png extension
                .on("end", () => {
                    console.log(`Thumbnail created: ${thumbnailPath}`);
                    resolve(thumbnailPath);
                })
                .on("error", (err) => reject(err))
                .run();
        });
    } else {
        return Promise.reject(
            new Error("Error failed to create thumbnail: " + filePath)
        );
    }
}

// SQLite3 database
const db = new sqlite3.Database(DATABASE_PATH, (err) => {
    if (err) {
        console.error(err.message);
        process.exit(1);
    }
    console.log("Connected to SQLite3 database.");
});

// Create tables
const createTables = `
CREATE TABLE IF NOT EXISTS images (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    relativePath TEXT UNIQUE NOT NULL,
    dateTaken TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS tags (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    imageId INTEGER NOT NULL,
    tag TEXT NOT NULL,
    dateAdded DATETIME DEFAULT CURRENT_TIMESTAMP,
    pending INTEGER NOT NULL DEFAULT 0,
    UNIQUE(imageId, tag),
    FOREIGN KEY (imageId) REFERENCES images(id) ON DELETE CASCADE
);
`;

db.exec(createTables, (err) => {
    if (err) console.error("Error creating tables:", err.message);

    // Existing databases predate the `pending` column; CREATE TABLE IF NOT
    // EXISTS doesn't alter already-created tables, so add it explicitly.
    db.run(
        "ALTER TABLE tags ADD COLUMN pending INTEGER NOT NULL DEFAULT 0",
        (err) => {
            if (err && !err.message.includes("duplicate column name")) {
                console.error("Error adding pending column:", err.message);
                process.exit(1);
            }
            startServer();
        }
    );
});

// Middleware
app.use(express.static(PUBLIC_DIR));
app.use(express.json());

app.use("/images", express.static(IMAGE_DIR));
app.use("/thumbnails", express.static(THUMBNAIL_DIR));

// Parse date from filename or use file's last modified time
function parseDateFromFilename(filename) {
    // Prefix could be IMG, MVIMG, PXL, etc. Example: PXL_12345678_123456123.jpg
    const regex = /^.*_(\d{8})_(\d{6})\d{3}/;
    const match = filename.match(regex);
    if (match) {
        const dateStr = match[1] + match[2];
        return moment(dateStr, "YYYYMMDDHHmmss").toISOString();
    }

    const regexIPhone = /IMG(?:_E)?_(\d{8})_(\d{6})/; // ex. IMG_20240128_142530.JPG
    const matchIPhone = filename.match(regexIPhone);

    if (matchIPhone) {
        const dateStr = matchIPhone[1] + matchIPhone[2];
        return moment(dateStr, "YYYYMMDDHHmmss").toISOString();
    }

    return null;
}

// add an array of tags to an image
function addImageTags(id, tags, pending, callback) {
    if (tags.length == 0) {
        callback();
        return;
    }
    // Adding a tag approves an existing pending one, but a pending tag never
    // downgrades one that is already approved
    const insertTags = db.prepare(
        `INSERT INTO tags (imageId, tag, pending) VALUES (?, ?, ?)
         ON CONFLICT(imageId, tag) DO UPDATE SET pending = 0
         WHERE excluded.pending = 0`
    );
    tags.forEach((tag) => {
        tag = tag
            .toLowerCase()
            .trim()
            .replace(/[^a-z0-9\-\s]/g, "")
            .replace(/\s/g, "-");
        if (tag.length > 0) {
            insertTags.run(id, tag, pending ? 1 : 0, (err) => {
                if (err) {
                    console.error("Error inserting tag:", err.message);
                }
            });
        }
    });
    insertTags.finalize(callback);
}

function getThumbnailPath(filePath) {
    const fileName = path.basename(filePath);
    const relativePath = path.relative(IMAGE_DIR, filePath);
    const baseThumbnailPath = path.join(THUMBNAIL_DIR, relativePath);

    if (isImage(fileName)) {
        return baseThumbnailPath;
    } else if (isVideo(fileName)) {
        return path.format({
            dir: path.dirname(baseThumbnailPath), // Preserve the folder structure
            name: path.parse(fileName).name, // Get filename without extension
            ext: ".jpg", // Video thumbnails are stored as JPGs
        });
    } else {
        console.error("Error: Invalid file type:", filePath);
        return null; // Explicitly return null for invalid types
    }
}

function registerFile(filePath) {
    const fileName = path.basename(filePath);
    const relativePath = path.relative(IMAGE_DIR, filePath);
    const thumbnailPath = getThumbnailPath(filePath);

    if (thumbnailPath == null) {
        console.error("Error failed to get thumbnail path:", filePath);
        return;
    }

    const dateTaken =
        parseDateFromFilename(fileName) ||
        fs.statSync(filePath).mtime.toISOString();

    db.get(
        "SELECT id FROM images WHERE relativePath = ?",
        [relativePath],
        (err, row) => {
            if (err) {
                console.error("Error querying database:", err.message);
            } else {
                // Generate thumbnail at the same path, but within the thumbnail dir
                if (!fs.existsSync(thumbnailPath)) {
                    createThumbnail(filePath, thumbnailPath).catch((e) =>
                        console.error(e)
                    );
                }

                // If there is no record of this image, create one
                if (!row) {
                    db.run(
                        "INSERT INTO images (relativePath, dateTaken) VALUES (?, ?)",
                        [relativePath, dateTaken],
                        function (err) {
                            if (err) {
                                console.error(
                                    "Error inserting image:",
                                    err.message
                                );
                            } else {
                                // Add folder names as tags to images
                                const folderNames = path
                                    .dirname(relativePath)
                                    .split(path.sep)
                                    .filter(Boolean); // ["asd", "def"]

                                // Add "video" tag to video files
                                const TypeTags = isVideo(fileName)
                                    ? ["video"]
                                    : [];

                                const lastID = this.lastID;
                                addImageTags(
                                    lastID,
                                    [...folderNames, ...TypeTags],
                                    false,
                                    () => {}
                                );
                            }
                        }
                    );
                }
            }
        }
    );
}

function unregisterFile(filePath) {
    const relativePath = path.relative(IMAGE_DIR, filePath);
    const thumbnailPath = path.join(THUMBNAIL_DIR, relativePath);

    // Delete the thumbnail if it exists
    fs.unlink(thumbnailPath, (err) => {
        if (err && err.code !== "ENOENT") {
            console.error("Error deleting thumbnail:", err.message);
        } else if (!err) {
            console.log(`Deleted thumbnail: ${thumbnailPath}`);
        }
    });

    db.run(
        "DELETE FROM images WHERE relativePath = ?",
        [relativePath],
        (err) => {
            if (err) console.error("Error deleting image:", err.message);
        }
    );
}

// Validate files and update the database
async function validateDatabaseAndFiles() {
    const files = fs.readdirSync(IMAGE_DIR);
    files.forEach((file) => {
        const filePath = path.join(IMAGE_DIR, file);
        const stats = fs.statSync(filePath);
        if (stats && stats.isFile()) {
            registerFile(filePath);
        }
    });
}

const pendingFiles = new Map(); // Track files being processed
function waitForFileStability(filePath, callback) {
    if (pendingFiles.has(filePath)) {
        clearTimeout(pendingFiles.get(filePath)); // Reset timer if event fires again
    }

    const checkFile = () => {
        fs.stat(filePath, (err, stats) => {
            if (err) {
                console.error("Error checking file status:", err.message);
                pendingFiles.delete(filePath);
                return;
            }

            const lastSize = pendingFiles.get(filePath)?.size || 0;
            if (stats.size > lastSize) {
                // File is still growing, wait a bit longer
                pendingFiles.set(filePath, {
                    size: stats.size,
                    timeout: setTimeout(checkFile, FILE_STABILITY_DELAY),
                });
            } else if (stats.size > 0) {
                // File has stopped growing, process it (as long as it's not completely empty)
                pendingFiles.delete(filePath);
                callback();
            }
        });
    };

    // Start stability check
    pendingFiles.set(filePath, {
        size: 0,
        timeout: setTimeout(checkFile, FILE_STABILITY_DELAY),
    });
}

// Watch directory for changes (only care about file changes)
function watchDirectory() {
    const watcher = chokidar.watch(IMAGE_DIR, {
        persistent: true,
        depth: 10,
        alwaysStat: true,
    });

    watcher.on("add", (filePath, stats) => {
        if (stats && stats.isFile()) {
            waitForFileStability(filePath, () => registerFile(filePath));
        }
    });
    watcher.on("unlink", (filePath, stats) => {
        if (stats && stats.isFile()) {
            unregisterFile(filePath);
        }
    });
}

// Query for images by date range
app.get("/api/images/date-range", (req, res) => {
    const { startDate, endDate } = req.query;
    db.all(
        "SELECT * FROM images WHERE dateTaken BETWEEN ? AND ? ORDER BY dateTaken ASC",
        [startDate, endDate],
        (err, rows) => {
            if (err) {
                res.status(500).json({ error: "Database error" });
            } else {
                res.json(rows);
            }
        }
    );
});

// Query for images by month across all years
app.get("/api/images/month", (req, res) => {
    const { month } = req.query;

    if (!month || isNaN(month) || month < 1 || month > 12) {
        return res.status(400).json({
            error: "Invalid month. Please provide a number between 1 and 12.",
        });
    }

    // Zero-pad the month if it's a single digit (e.g., '10' for October)
    const paddedMonth = month.padStart(2, "0");

    db.all(
        `SELECT * FROM images WHERE strftime('%m', dateTaken) = ? ORDER BY dateTaken ASC`,
        [paddedMonth],
        (err, rows) => {
            if (err) {
                res.status(500).json({ error: "Database error" });
            } else {
                res.json(rows);
            }
        }
    );
});

// Query for images by multiple tags
app.get("/api/images/tags", (req, res) => {
    const { tags } = req.query;

    if (!tags || !Array.isArray(tags)) {
        return res
            .status(400)
            .json({ error: "Tags must be provided as an array" });
    }

    // Generate placeholders for query
    const placeholders = tags.map(() => "?").join(", ");

    db.all(
        `SELECT DISTINCT images.* FROM images
         JOIN tags ON images.id = tags.imageId
         WHERE tags.pending = 0 AND tags.tag IN (${placeholders})
         ORDER BY images.dateTaken ASC`,
        tags,
        (err, rows) => {
            if (err) {
                res.status(500).json({ error: "Database error" });
            } else {
                res.json(rows);
            }
        }
    );
});

// Endpoint to filter images by includeTags, excludeTags, selected months, and selected years
app.get("/api/images/filter", (req, res) => {
    const {
        includeTags,
        excludeTags,
        requiredTags,
        selectedMonths,
        selectedYears,
    } = req.query;

    // Parse and validate input
    const includeTagsArray = includeTags ? includeTags.split(",") : [];
    const excludeTagsArray = excludeTags ? excludeTags.split(",") : [];
    const requiredTagsArray = requiredTags ? requiredTags.split(",") : [];
    const selectedMonthsArray = selectedMonths ? selectedMonths.split(",") : [];
    const selectedYearsArray = selectedYears ? selectedYears.split(",") : [];

    const monthCondition =
        selectedMonthsArray.length > 0
            ? `AND CAST(strftime('%m', dateTaken) AS INTEGER) IN (${selectedMonthsArray
                  .map(() => "?")
                  .join(",")})`
            : "";
    const yearCondition =
        selectedYearsArray.length > 0
            ? `AND strftime('%Y', dateTaken) IN (${selectedYearsArray
                  .map(() => "?")
                  .join(",")})`
            : "";

    // Base query
    let query = `
        SELECT images.* 
        FROM images
        LEFT JOIN tags ON images.id = tags.imageId
        WHERE 1=1
    `;

    // Include images containing at least one of the includeTags
    if (includeTagsArray.length > 0) {
        query += ` AND images.id IN (
            SELECT imageId
            FROM tags
            WHERE pending = 0 AND tag IN (${includeTagsArray
                .map(() => "?")
                .join(",")})
        )`;
    }

    // Exclude images containing any of the excludeTags
    if (excludeTagsArray.length > 0) {
        query += ` AND images.id NOT IN (
            SELECT imageId
            FROM tags
            WHERE pending = 0 AND tag IN (${excludeTagsArray
                .map(() => "?")
                .join(",")})
        )`;
    }

    // Include only images containing all requiredTags
    if (requiredTagsArray.length > 0) {
        query += requiredTagsArray
            .map(
                () => `
                AND images.id IN (
                    SELECT imageId
                    FROM tags
                    WHERE pending = 0 AND tag = ?
                )
            `
            )
            .join("");
    }

    // Add month condition
    query += ` ${monthCondition} ${yearCondition} GROUP BY images.id ORDER BY images.dateTaken ASC`;

    // Parameters for the query (included in order they're added to the query string)
    const params = [
        ...includeTagsArray,
        ...excludeTagsArray,
        ...requiredTagsArray,
        ...selectedMonthsArray,
        ...selectedYearsArray,
    ];

    // Execute query
    db.all(query, params, (err, rows) => {
        if (err) {
            console.error("Error filtering images:", err.message);
            return res.status(500).json({ error: "Database error" });
        }
        res.json(rows);
    });
});

// Get tags for a specific image (both approved and pending)
app.get("/api/images/:id/tags", (req, res) => {
    const { id } = req.params;

    db.all(
        "SELECT tag, pending FROM tags WHERE imageId = ?",
        [id],
        (err, rows) => {
            if (err) {
                res.status(500).json({ error: "Database error" });
            } else {
                const tags = rows.map((row) => ({
                    tag: row.tag,
                    pending: !!row.pending,
                }));
                res.json(tags);
            }
        }
    );
});

// Add tags to an image
app.post("/api/images/:id/tags", (req, res) => {
    const { id } = req.params;
    const { tags, pending } = req.body;

    if (!Array.isArray(tags)) {
        return res.status(400).json({ error: "Tags must be an array" });
    }

    addImageTags(id, tags, !!pending, () =>
        res.status(200).send("Tags added successfully (duplicates ignored)")
    );
});

// Approve a pending tag
app.post("/api/images/:id/tags/approve", (req, res) => {
    const { id } = req.params;
    const { tag } = req.body;

    if (!tag) {
        return res.status(400).json({ error: "Tag must be provided" });
    }

    db.run(
        "UPDATE tags SET pending = 0 WHERE imageId = ? AND tag = ?",
        [id, tag],
        (err) => {
            if (err) {
                res.status(500).json({ error: "Database error" });
            } else {
                res.status(200).send("Tag approved successfully");
            }
        }
    );
});

// Remove a tag from an image
app.delete("/api/images/:id/tags", (req, res) => {
    const { id } = req.params;
    const { tag } = req.body;

    if (!tag) {
        return res.status(400).json({ error: "Tag must be provided" });
    }

    db.run(
        "DELETE FROM tags WHERE imageId = ? AND tag = ?",
        [id, tag],
        (err) => {
            if (err) {
                res.status(500).json({ error: "Database error" });
            } else {
                res.status(200).send("Tag removed successfully");
            }
        }
    );
});

// Get all distinct tags
app.get("/api/tags", (req, res) => {
    db.all(
        "SELECT tag, COUNT(id) FROM tags WHERE pending = 0 GROUP BY tag ORDER BY COUNT(id) DESC",
        [],
        (err, rows) => {
            if (err) {
                res.status(500).json({ error: "Database error" });
            } else {
                const tags = rows.map((row) => row.tag);
                res.json(tags);
            }
        }
    );
});

// Get all images with no tags
app.get("/api/images/no-tags", (req, res) => {
    const query = `
        SELECT images.*
        FROM images
        LEFT JOIN tags ON images.id = tags.imageId AND tags.pending = 0
        WHERE tags.imageId IS NULL
        ORDER BY images.dateTaken ASC
    `;

    db.all(query, [], (err, rows) => {
        if (err) {
            console.error("Error fetching images with no tags:", err.message);
            return res.status(500).json({ error: "Database error" });
        }

        res.json(rows);
    });
});

// Returns why an image's stored date is suspect, or null if it looks correct
function getDateIssue(image) {
    if (!moment(image.dateTaken, moment.ISO_8601, true).isValid()) {
        return "invalid-date";
    }

    const filenameDate = parseDateFromFilename(
        path.basename(image.relativePath)
    );
    if (!filenameDate) {
        // registerFile fell back to the file's last modified time
        return "filename-not-parsed";
    }

    return moment(filenameDate).isSame(image.dateTaken)
        ? null
        : "filename-mismatch";
}

// Audit stored dates, returning only the images with a suspect date
app.get("/api/images/date-audit", (req, res) => {
    const suspectImages = [];
    let rowError = null;

    // db.each avoids loading the whole table into memory on the Pi
    db.each(
        "SELECT * FROM images ORDER BY relativePath ASC",
        [],
        (err, row) => {
            if (err) {
                rowError = err;
                return;
            }
            const issue = getDateIssue(row);
            if (issue) {
                suspectImages.push({ ...row, issue });
            }
        },
        (err) => {
            const auditError = err || rowError;
            if (auditError) {
                console.error("Error auditing dates:", auditError.message);
                return res.status(500).json({ error: "Database error" });
            }
            res.json(suspectImages);
        }
    );
});

// Index existing files and start the watcher (called once the schema is ready)
function startServer() {
    app.listen(PORT, async () => {
        await validateDatabaseAndFiles();
        watchDirectory();
        console.log(`Server is running on http://localhost:${PORT}`);
    });
}
