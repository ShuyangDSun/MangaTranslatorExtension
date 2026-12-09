const scannedSources = new Set();
const translatedImages = new Map();
let translationEnabled = false;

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
        render: {
          renderer: "manga2eng",
          alignment: "center",
          direction: "horizontal",
          no_hyphenation: true,
          uppercase: false,
          disable_font_border: false,
        },
        detector: {
          detector: "ctd",
          detection_size: 2048,
          unclip_ratio: 2.3,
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
    !(img instanceof HTMLImageElement)
  ) {
    return;
  }

  if (!img.complete || img.naturalWidth === 0) {
    img.addEventListener("load", () => inspectImage(img), { once: true });
    return;
  }

  // if the img is already translated then just use that
  if (translatedImages.has(img)) {
    const translatedSrc = translatedImages.get(img);

    if (img.src !== translatedSrc) {
      img.src = translatedSrc;
    }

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
  sendToBackend(src).then(dataUrl => {
    if (
      !dataUrl ||
      !translationEnabled ||
      !img.isConnected
    ) {
      return;
    }

    img.dataset.originalSrc = src;
    img.src = dataUrl;
    translatedImages.set(img, dataUrl);
  });
}

// Scan document for all images
function scanImages(root = document) {
  root.querySelectorAll("img").forEach(inspectImage);
}

// Return images back to original state when extension is turned off
function restoreImages() {
  for (const img of translatedImages.keys()) {
    if (img.dataset.originalSrc) {
      img.src = img.dataset.originalSrc;
    }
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

// Toggle features
function setTranslationEnabled(enabled) {
  translationEnabled = Boolean(enabled);

  if (translationEnabled) {
    scanImages();
  } else {
    restoreImages();
  }
}

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === "local" && changes.translateImages) {
    setTranslationEnabled(changes.translateImages.newValue);
  }
});

chrome.storage.local.get({ translateImages: false }).then(({ translateImages }) => {
  setTranslationEnabled(translateImages);
});
