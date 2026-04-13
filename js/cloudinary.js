// ==========================================
// CLOUDINARY CONFIGURATION - BIGGY'S STORE
// ==========================================

const cloudinaryConfig = {
  cloudName: "dphjpjutz",
  uploadPreset: "biggys_unsigned",
  // Note: API Key not needed for unsigned uploads via widget
  folder: "e_commerce_for_biggy",
};

// ==========================================
// UPLOAD WIDGET (Recommended - More Secure)
// ==========================================

function openCloudinaryUploadWidget(callback) {
  const widget = cloudinary.createUploadWidget(
    {
      cloudName: cloudinaryConfig.cloudName,
      uploadPreset: cloudinaryConfig.uploadPreset,
      folder: cloudinaryConfig.folder,

      // Security settings
      uniqueFilename: true,
      useFilename: false,

      // Upload sources
      sources: ["local", "url", "camera", "google_drive", "dropbox"],
      multiple: false,
      maxFiles: 1,
      maxFileSize: 5000000, // 5MB

      // Image cropping
      cropping: true,
      croppingAspectRatio: 4 / 5, // Portrait for bags
      showSkipCropButton: false,
      croppingCoordinatesMode: "custom",

      // Auto-optimization
      transformation: [
        { width: 800, height: 1000, crop: "limit" },
        { quality: "auto:good" },
        { fetch_format: "auto" },
      ],

      // Theme matching your brown luxury style
      styles: {
        palette: {
          window: "#FFFFFF",
          windowBorder: "#8b5a2b",
          tabIcon: "#8b5a2b",
          menuIcons: "#8b5a2b",
          textDark: "#2c2c2c",
          textLight: "#FFFFFF",
          link: "#8b5a2b",
          action: "#8b5a2b",
          inactiveTabIcon: "#a1887f",
          error: "#c62828",
          inProgress: "#8b5a2b",
          complete: "#2e7d32",
          sourceBg: "#fafafa",
        },
        fonts: {
          default: {
            active: true,
          },
        },
      },

      // Text customization
      text: {
        en: {
          menu: {
            files: "My Files",
            web: "Product URL",
            camera: "Camera",
            gsearch: "Google Images",
            gdrive: "Google Drive",
            dropbox: "Dropbox",
          },
          local: {
            browse: "Choose Image",
            dd_title_single: "Drop image here",
          },
        },
      },
    },
    (error, result) => {
      if (error) {
        console.error("Cloudinary widget error:", error);
        showToast("❌ Upload failed: " + error.message, "error");
        return;
      }

      if (result && result.event === "success") {
        console.log("Upload successful:", result.info);

        // Return data to callback
        callback({
          url: result.info.secure_url,
          publicId: result.info.public_id,
          thumbnail: result.info.thumbnail_url,
        });

        showToast("✅ Image uploaded successfully!", "success");
      }

      // Handle other events
      if (result && result.event === "abort") {
        console.log("Upload aborted by user");
      }
    },
  );

  widget.open();
}

// ==========================================
// DIRECT UPLOAD (Alternative - No Widget)
// ==========================================

async function uploadToCloudinary(file, onProgress) {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("upload_preset", cloudinaryConfig.uploadPreset);
  formData.append("folder", cloudinaryConfig.folder);

  try {
    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudinaryConfig.cloudName}/image/upload`,
      {
        method: "POST",
        body: formData,
      },
    );

    if (!response.ok) {
      throw new Error("Upload failed");
    }

    const data = await response.json();
    return {
      url: data.secure_url,
      publicId: data.public_id,
      thumbnail: data.thumbnail_url,
    };
  } catch (error) {
    console.error("Cloudinary upload error:", error);
    throw error;
  }
}

// Upload with progress tracking
function uploadToCloudinaryWithProgress(file, onProgress) {
  return new Promise((resolve, reject) => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("upload_preset", cloudinaryConfig.uploadPreset);
    formData.append("folder", cloudinaryConfig.folder);

    const xhr = new XMLHttpRequest();

    // Progress tracking
    xhr.upload.addEventListener("progress", (e) => {
      if (e.lengthComputable) {
        const percentComplete = Math.round((e.loaded / e.total) * 100);
        if (onProgress) onProgress(percentComplete);
      }
    });

    xhr.addEventListener("load", () => {
      if (xhr.status === 200) {
        const data = JSON.parse(xhr.responseText);
        resolve({
          url: data.secure_url,
          publicId: data.public_id,
          thumbnail: data.thumbnail_url,
        });
      } else {
        reject(new Error("Upload failed: " + xhr.statusText));
      }
    });

    xhr.addEventListener("error", () => {
      reject(new Error("Network error during upload"));
    });

    xhr.open(
      "POST",
      `https://api.cloudinary.com/v1_1/${cloudinaryConfig.cloudName}/image/upload`,
    );
    xhr.send(formData);
  });
}

// ==========================================
// IMAGE PREVIEW & MANAGEMENT
// ==========================================

function showImagePreview(url, containerId = "imagePreviewContainer") {
  const container = document.getElementById(containerId);
  if (!container) return;

  container.innerHTML = `
    <div class="image-preview-box">
      <img src="${url}" alt="Product Preview" loading="lazy">
      <button type="button" onclick="clearImagePreview('${containerId}')" class="remove-image-btn" title="Remove image">
        <i class="fas fa-times"></i>
      </button>
    </div>
  `;

  // Update hidden input
  const hiddenInput = document.getElementById("newProductImage");
  if (hiddenInput) hiddenInput.value = url;
}

function clearImagePreview(containerId = "imagePreviewContainer") {
  const container = document.getElementById(containerId);
  if (container) container.innerHTML = "";

  const hiddenInput = document.getElementById("newProductImage");
  if (hiddenInput) hiddenInput.value = "";
}

// ==========================================
// EXPOSE FUNCTIONS GLOBALLY
// ==========================================

window.openCloudinaryUploadWidget = openCloudinaryUploadWidget;
window.uploadToCloudinary = uploadToCloudinary;
window.uploadToCloudinaryWithProgress = uploadToCloudinaryWithProgress;
window.showImagePreview = showImagePreview;
window.clearImagePreview = clearImagePreview;

console.log("Cloudinary configured for:", cloudinaryConfig.cloudName);
