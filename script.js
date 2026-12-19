
const imageInput = document.getElementById("imageInput");
const dropZone = document.getElementById("dropZone");
const previewContainer = document.getElementById("previewContainer");
const previewImage = document.getElementById("previewImage");
const analyzeButton = document.getElementById("analyzeButton");
const removeButton = document.getElementById("removeButton");
const statusMessage = document.getElementById("statusMessage");

const emptyResult = document.getElementById("emptyResult");
const resultContent = document.getElementById("resultContent");
const resultBadge = document.getElementById("resultBadge");
const confidenceValue = document.getElementById("confidenceValue");
const confidenceBar = document.getElementById("confidenceBar");
const resultDescription = document.getElementById("resultDescription");

let selectedFile = null;
let previewUrl = null;

function selectImage(file) {
    if (!file) return;

    if (!file.type.startsWith("image/")) {
        alert("Please select a valid image.");
        return;
    }

    if (file.size > 10 * 1024 * 1024) {
        alert("Image must be smaller than 10 MB.");
        return;
    }

    selectedFile = file;

    if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
    }

    previewUrl = URL.createObjectURL(file);
    previewImage.src = previewUrl;

    previewContainer.style.display = "block";
    analyzeButton.disabled = false;
    statusMessage.textContent = "Image selected successfully.";

    emptyResult.style.display = "flex";
    resultContent.style.display = "none";
}

imageInput.addEventListener("change", (event) => {
    selectImage(event.target.files[0]);
});

dropZone.addEventListener("dragover", (event) => {
    event.preventDefault();
    dropZone.classList.add("dragging");
});

dropZone.addEventListener("dragleave", () => {
    dropZone.classList.remove("dragging");
});

dropZone.addEventListener("drop", (event) => {
    event.preventDefault();
    dropZone.classList.remove("dragging");
    selectImage(event.dataTransfer.files[0]);
});

removeButton.addEventListener("click", () => {
    selectedFile = null;

    if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
        previewUrl = null;
    }

    previewImage.src = "";
    imageInput.value = "";
    previewContainer.style.display = "none";
    analyzeButton.disabled = true;
    statusMessage.textContent = "Upload an image to start.";
});

analyzeButton.addEventListener("click", async () => {
    if (!selectedFile) return;

    analyzeButton.disabled = true;
    analyzeButton.textContent = "Analyzing...";
    statusMessage.textContent = "Please wait while the model analyzes the image.";

    const formData = new FormData();
    formData.append("file", selectedFile);

    try {
        const response = await fetch("/predict", {
            method: "POST",
            body: formData
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.detail || "Prediction failed.");
        }

        emptyResult.style.display = "none";
        resultContent.style.display = "block";

        resultBadge.textContent = data.prediction;

        const isCrack = data.prediction === "Crack Detected";
        resultBadge.className = "result-badge " + (isCrack ? "crack" : "safe");

        confidenceValue.textContent = data.confidence + "%";
        confidenceBar.style.width = data.confidence + "%";

        resultDescription.textContent = isCrack
            ? "The model detected crack-like patterns in the uploaded surface image. Further physical inspection is recommended."
            : "The model did not detect crack-like patterns in the uploaded surface image. This result does not guarantee that the surface is defect-free.";

        statusMessage.textContent = "Analysis completed successfully.";

    } catch (error) {
        statusMessage.textContent = error.message;
        alert("Error: " + error.message);

    } finally {
        analyzeButton.disabled = !selectedFile;
        analyzeButton.textContent = "Analyze Surface";
    }
});
