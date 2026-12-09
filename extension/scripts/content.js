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
    !(img instanceof HTMLImageElement) ||
    img.isTranslated
  ) {
    return;
  }

  if (!img.complete || img.naturalWidth === 0) {
    img.addEventListener("load", () => inspectImage(img), { once: true });
    return;
  }

  const src = img.currentSrc || img.src;

  if (!src || img.naturalWidth < 300 || img.naturalHeight < 300) {
    return;
  }

  // if the img is already translated then just use that
  if (translatedImages.has(src)) {
    const translatedSrc = translatedImages.get(src);

    if (img.src !== translatedSrc) {
      img.dataset.originalSrc = src;
      img.src = translatedSrc;
      img.isTranslated = true;
    }

    return;
  }

  sendToBackend(src).then(dataUrl => {
    if (
      !dataUrl
    ) {
      return;
    }

    img.dataset.originalSrc = src;
    img.src = dataUrl;
    img.isTranslated = true;
    translatedImages.set(src, dataUrl);
  });
}

// Scan document for all images
function scanImages(root = document) {
  root.querySelectorAll("img").forEach(inspectImage);
}

// Return images back to original state when extension is turned off
function restoreImages() {
  console.log("RESTORING")
  document.querySelectorAll("img").forEach(img => {
    console.log("HEREEE", img.dataset)
    if (img?.dataset?.originalSrc) {
      img.src = img.dataset.originalSrc;
      img.isTranslated = false;
    }
  }
)};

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
