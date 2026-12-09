const scannedSources = new Set();
const translatedImages = new Set();
let translationEnabled = false;
let translationGeneration = 0;

// send to backend to translate
async function sendToBackend(src) {
  try {
    const result = await chrome.runtime.sendMessage({
      type: "translate-image",
      src,
      config: {
        translator: {
          translator: "sugoi",
          target_lang: "ENG",
        },
      },
    });

    if (!result?.ok) {
      throw new Error(result?.error || "Unknown translation error");
    }

    return result.dataUrl;
  } catch (error) {
    console.log("Failed to fetch data:", error);
  }
}

// Check if image should be sent to be translated
function inspectImage(img) {
  if (
    !translationEnabled ||
    !(img instanceof HTMLImageElement) ||
    img.dataset.translationApplied === "true"
  ) {
    return;
  }

  if (!img.complete || img.naturalWidth === 0) {
    img.addEventListener("load", () => inspectImage(img), { once: true });
    return;
  }

  const src = img.currentSrc || img.src;

  if (!src || scannedSources.has(src)) {
    return;
  }

  if (img.naturalWidth < 300 || img.naturalHeight < 300) {
    return;
  }

  scannedSources.add(src);
  const requestGeneration = translationGeneration;

  sendToBackend(src).then(dataUrl => {
    if (
      !dataUrl ||
      !translationEnabled ||
      requestGeneration !== translationGeneration ||
      !img.isConnected
    ) {
      return;
    }

    img.dataset.originalSrc = src;
    img.dataset.translationApplied = "true";
    img.src = dataUrl;
    translatedImages.add(img);
  });
}

// Scan document for all images
function scanImages(root = document) {
  root.querySelectorAll("img").forEach(inspectImage);
}

// Return images back to original state when extension is turned off
function restoreImages() {
  translatedImages.forEach(img => {
    if (img.dataset.originalSrc) {
      img.src = img.dataset.originalSrc;
    }

    delete img.dataset.originalSrc;
    delete img.dataset.translationApplied;
  });

  translatedImages.clear();
  scannedSources.clear();
}

function setTranslationEnabled(enabled) {
  translationEnabled = Boolean(enabled);
  translationGeneration += 1;

  if (translationEnabled) {
    scanImages();
  } else {
    restoreImages();
  }
}

// Update when images load/change
const observer = new MutationObserver(mutations => {
  for (const mutation of mutations) {
    if (mutation.type === "attributes" && mutation.target instanceof HTMLImageElement) {
      inspectImage(mutation.target);
      continue;
    }

    for (const node of mutation.addedNodes) {
      if (!(node instanceof Element)) continue;

      if (node.matches("img")) {
        inspectImage(node);
      } else if (node instanceof HTMLSourceElement) {
        const img = node.closest("picture")?.querySelector("img");
    
        if (img) {
          inspectImage(img);
        }
      }

      scanImages(node);
    }
  }
});

observer.observe(document.documentElement, {
  childList: true,
  subtree: true,
  attributes: true,
  attributeFilter: ["src", "srcset"],
});

// Check for toggle
chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === "local" && changes.translateImages) {
    setTranslationEnabled(changes.translateImages.newValue);
  }
});

chrome.storage.local.get({ translateImages: false }).then(({ translateImages }) => {
  setTranslationEnabled(translateImages);
});
