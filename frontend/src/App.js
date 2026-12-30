import { useState, useEffect } from "react";

function SelectableTagContainer({
    tags,
    containerSelectionType = "explicit",
    updateTagState,
}) {
    // containerSelectionType one of "explicit" (for tags) or "include" (for dates)

    const [tagSelectionType, setTagSelectionType] = useState(new Map());

    function handleTagClick(tag) {
        if (containerSelectionType === "explicit") {
            let currentSelectionType = tagSelectionType.get(tag);
            let newSelectionType;
            switch (currentSelectionType) {
                case "require":
                    newSelectionType = "include";
                    break;
                case "include":
                    newSelectionType = "exclude";
                    break;
                case "exclude":
                    newSelectionType = "";
                    break;
                default:
                    newSelectionType = "require";
            }
            updateTagState(tag, newSelectionType);
            setTagSelectionType(
                (map) => new Map(map.set(tag, newSelectionType))
            );
        } else if (containerSelectionType === "include") {
            let currentSelectionType = tagSelectionType.get(tag);
            let newSelectionType =
                currentSelectionType === "include" ? "" : "include";
            updateTagState(tag, newSelectionType);
            setTagSelectionType(
                (map) => new Map(map.set(tag, newSelectionType))
            );
        }
    }

    function HandleTagRightClick(tag) {
        let newMap = new Map(tagSelectionType);
        newMap.delete(tag);
        updateTagState(tag, "");
        setTagSelectionType(newMap);
    }

    return (
        <div className="form-group">
            {tags.map((t) => (
                <SelectableTag
                    key={t}
                    tag={t}
                    selectionType={tagSelectionType.get(t)}
                    handleClick={() => handleTagClick(t)}
                    handleSpecialClick={(e) => {
                        e.preventDefault();
                        HandleTagRightClick(t);
                    }}
                />
            ))}
        </div>
    );
}

function SelectableTag({
    tag,
    selectionType = "",
    handleClick,
    handleSpecialClick,
    grey = false,
}) {
    // selectionType one of "include", "exclude", "require", ""
    return (
        <div
            className={"tag " + selectionType + (grey ? " greyback" : "")}
            onClick={handleClick}
            onContextMenu={handleSpecialClick}
        >
            {tag}
        </div>
    );
}

function PendingTag({ tag, onApprove, onDeny }) {
    return (
        <div className="tag pending">
            {tag}
            <button
                className="tag-action approve"
                onClick={onApprove}
                title="Approve tag"
            >
                &#10003;
            </button>
            <button
                className="tag-action deny"
                onClick={onDeny}
                title="Deny tag"
            >
                &#10005;
            </button>
        </div>
    );
}

function ExpandableContainer({ children }) {
    const [isOpen, setIsOpen] = useState(false);

    function clickMore() {
        setIsOpen(true);
    }

    return (
        <>
            {isOpen ? null : (
                <button className={"expandable"} onClick={clickMore}>
                    More v
                </button>
            )}
            <div
                className={"expandable-content"}
                style={{ display: isOpen ? "block" : "none" }}
            >
                {children}
            </div>
        </>
    );
}

function FocusView({ image, onCloseClick, onNextClick }) {
    if (!image) return <></>;

    const [tagsData, setTagsData] = useState({ tags: [], forImage: -1 });
    const [hideTags, setHideTags] = useState(
        localStorage.getItem("hideTags") === "true"
    );

    function onHideTagsChange(e) {
        setHideTags(e.target.checked);
        localStorage.setItem("hideTags", e.target.checked);
    }

    const [prevImage, setPrevImage] = useState(image);
    if (prevImage !== image) {
        setPrevImage(image);
    }
    if (image.id !== tagsData.forImage) {
        let newTagsData = { ...tagsData };
        newTagsData.forImage = image.id;
        newTagsData.tags = [];
        setTagsData(newTagsData);
        fetch(`/api/images/${image.id}/tags`)
            .then((response) => response.json())
            .then((json) => setTagsData({ tags: json, forImage: image.id }))
            .catch((error) => console.error(error));
    }

    function removeTag(tag) {
        let newTagsData = { ...tagsData };
        newTagsData.tags = tagsData.tags.filter((t) => t.tag !== tag);
        setTagsData(newTagsData);

        fetch(`/api/images/${image.id}/tags`, {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ tag }),
        });
    }

    function setTagPending(tag, pending) {
        setTagsData((prev) =>
            prev.forImage !== image.id
                ? prev
                : {
                      ...prev,
                      tags: prev.tags.map((t) =>
                          t.tag === tag ? { ...t, pending } : t
                      ),
                  }
        );
    }

    function approveTag(tag) {
        setTagPending(tag, false);

        fetch(`/api/images/${image.id}/tags/approve`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ tag }),
        })
            .then((response) => {
                if (!response.ok) {
                    throw new Error(`Failed to approve tag: ${tag}`);
                }
            })
            .catch((error) => {
                console.error(error);
                setTagPending(tag, true);
            });
    }

    function onImageTagsAdded(tags) {
        let newTagsData = { ...tagsData };
        let existingTags = new Set(tagsData.tags.map((t) => t.tag));
        let addedTags = tags
            .filter((tag) => !existingTags.has(tag))
            .map((tag) => ({ tag, pending: false }));
        newTagsData.tags = [
            ...tagsData.tags.map((t) =>
                tags.includes(t.tag) ? { ...t, pending: false } : t
            ),
            ...addedTags,
        ];
        setTagsData(newTagsData);
    }

    let approvedTags =
        tagsData.forImage !== image.id
            ? []
            : tagsData.tags.filter((t) => !t.pending);
    let pendingTags =
        tagsData.forImage !== image.id
            ? []
            : tagsData.tags.filter((t) => t.pending);

    let tagRenderers = approvedTags.map(({ tag }) => (
        <SelectableTag
            key={tag}
            tag={tag}
            handleClick={() => removeTag(tag)}
            grey={true}
        />
    ));

    let pendingTagRenderers = pendingTags.map(({ tag }) => (
        <PendingTag
            key={tag}
            tag={tag}
            onApprove={() => approveTag(tag)}
            onDeny={() => removeTag(tag)}
        />
    ));

    const imageRegex = /\.(jpe?g|png|gif|bmp|webp|tiff|heic|avif)$/i;
    const videoRegex = /\.(mp4|mkv|mov|avi|wmv|flv|webm|mpeg|mpg)$/i;

    let fileName = image.relativePath.split("/").pop();
    let isImage = imageRegex.test(fileName);
    let isVideo = videoRegex.test(fileName);

    return (
        <div id="focused-view">
            <button id="close-focused-view" onClick={onCloseClick}>
                Close
            </button>
            <div className="img-wrapper">
                {isImage && (
                    <img
                        key={image.id}
                        alt="Focused View"
                        src={`/images/${image.relativePath}`}
                    />
                )}
                {isVideo && (
                    <video
                        controls
                        loop
                        src={`/images/${image.relativePath}`}
                    />
                )}
                <div id="focused-title">
                    {image.relativePath}
                    <br />
                    {image.dateTaken}
                </div>
                {!hideTags && (
                    <div className="tags">
                        {tagRenderers}
                        {pendingTagRenderers}
                    </div>
                )}
            </div>
            <button
                className="nav-buttons"
                id="prev"
                onClick={() => onNextClick(-1)}
            >
                &#8249; Previous
            </button>
            <button
                className="nav-buttons"
                id="next"
                onClick={() => onNextClick(1)}
            >
                Next &#8250;
            </button>
            <label id="hide-tags-label">
                <input
                    type="checkbox"
                    checked={hideTags}
                    onChange={onHideTagsChange}
                />
                Hide tags
            </label>
            {!hideTags && (
                <AddTagForm imageId={image.id} onTagsAdded={onImageTagsAdded} />
            )}
        </div>
    );
}

function AddTagForm({ onTagsAdded, imageId }) {
    function onSubmit(e) {
        e.preventDefault();
        let formData = new FormData(e.target);
        const values = Object.fromEntries(formData.entries());
        let newTags = values["new-tags"]
            .split(",")
            .map((t) =>
                // Match the backend's normalization so existing tags are found
                t
                    .toLowerCase()
                    .trim()
                    .replace(/[^a-z0-9\-\s]/g, "")
                    .replace(/\s/g, "-")
            )
            .filter(Boolean);

        fetch(`/api/images/${imageId}/tags`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ tags: newTags }),
        });
        onTagsAdded(newTags);

        e.target.reset();
    }

    return (
        <form id="add-tags-form" onSubmit={onSubmit}>
            <input
                type="text"
                name="new-tags"
                placeholder="Enter tags separated by commas"
            />
            <button type="submit">Add Tags</button>
        </form>
    );
}

export default function App() {
    const [tags, setTags] = useState([]);
    const [selectedMonths, setSelectedMonths] = useState(new Set());
    const [selectedYears, setSelectedYears] = useState(new Set());
    const [tagSelections, setTagSelections] = useState({});
    const [images, setImages] = useState([]);
    const [focusedImage, setFocusedImage] = useState(null);

    // Load all existing tags
    useEffect(() => {
        fetch(`/api/tags`)
            .then((response) => response.json())
            .then((json) => setTags(json))
            .catch((error) => console.error(error));
    }, []);

    const years = Array.from(
        { length: new Date().getFullYear() - 2019 + 1 },
        (_, i) => (2019 + i).toString()
    );
    const months = [
        "January",
        "February",
        "March",
        "April",
        "May",
        "June",
        "July",
        "August",
        "September",
        "October",
        "November",
        "December",
    ];

    function handleTagChange(tag, newState) {
        setTagSelections((prev) => ({ ...prev, [tag]: newState }));
    }

    function handleMonthChange(tag, newState) {
        setSelectedMonths((prev) => {
            const newSelectedMonths = new Set(prev);
            if (newState) {
                newSelectedMonths.add(tag);
            } else {
                newSelectedMonths.delete(tag);
            }
            return newSelectedMonths;
        });
    }

    function handleYearChange(tag, newState) {
        setSelectedYears((prev) => {
            const newSelectedYears = new Set(prev);
            if (newState) {
                newSelectedYears.add(tag);
            } else {
                newSelectedYears.delete(tag);
            }
            return newSelectedYears;
        });
    }

    function handleSearch() {
        let params = {
            includeTags: Object.keys(tagSelections).filter(
                (key) => tagSelections[key] === "include"
            ),
            excludeTags: Object.keys(tagSelections).filter(
                (key) => tagSelections[key] === "exclude"
            ),
            requiredTags: Object.keys(tagSelections).filter(
                (key) => tagSelections[key] === "require"
            ),
            selectedMonths: Array.from(selectedMonths).map(
                (m) => months.indexOf(m) + 1
            ),
            selectedYears: Array.from(selectedYears).join(","),
        };

        const queryParams = new URLSearchParams(params).toString();
        fetch(`/api/images/filter?${queryParams}`)
            .then((response) => response.json())
            .then((json) => setImages(json))
            .catch((error) => console.error(error));
    }

    function focusImage(img) {
        setFocusedImage(img);
    }

    function closeFocusImage() {
        setFocusedImage(null);
    }

    function nextFocusImage(change) {
        let currentImageIndex = images.findIndex(
            (img) => img.id === focusedImage.id
        );
        console.log(currentImageIndex);

        // Sanity check
        if (change !== -1 && change !== 1) {
            return;
        }

        let newIndex =
            (currentImageIndex + change + images.length) % images.length;
        setFocusedImage(images[newIndex]);
    }

    let imageRenderers = images.map((img) => (
        <div className="image-container" key={img.id}>
            <img
                src={`/thumbnails/${img.relativePath.replace(
                    /\.[^/.]+$/,
                    ".jpg"
                )}`}
                loading="lazy"
                onClick={() => focusImage(img)}
            />
        </div>
    ));

    return (
        <>
            <h2>Tags</h2>
            <SelectableTagContainer
                tags={tags}
                containerSelectionType="explicit"
                updateTagState={handleTagChange}
            />
            <ExpandableContainer>
                <h2>Months</h2>
                <SelectableTagContainer
                    tags={months}
                    containerSelectionType="include"
                    updateTagState={handleMonthChange}
                />
                <h2>Years</h2>
                <SelectableTagContainer
                    tags={years}
                    containerSelectionType="include"
                    updateTagState={handleYearChange}
                />
            </ExpandableContainer>
            <input type="button" onClick={handleSearch} value="Search"></input>
            <div id="images">{imageRenderers}</div>

            {focusedImage && (
                <FocusView
                    image={focusedImage}
                    onCloseClick={closeFocusImage}
                    onNextClick={nextFocusImage}
                />
            )}
        </>
    );
}
