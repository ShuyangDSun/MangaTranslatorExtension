const TRANSLATOR_URL = "http://127.0.0.1:8000";

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type !== "translate-image") {
    return;
  }

  translateImage(message.src, message.config)
    .then(sendResponse)
    .catch(error => {
      sendResponse({
        ok: false,
        error: error.message,
      });
    });

  return true;
});

async function translateImage(src, config) {
  const response = await fetch(`${TRANSLATOR_URL}/translate/image`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      image: src,
      config,
    }),
  });

  if (!response.ok) {
    const details = await response.text();
    throw new Error(`Translation failed: ${response.status} ${details}`);
  }

  const contentType =
    response.headers.get("content-type") || "image/png";

  const buffer = await response.arrayBuffer();
  const bytes = new Uint8Array(buffer);

  let binary = "";
  const chunkSize = 32_768;

  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(
      ...bytes.subarray(offset, offset + chunkSize),
    );
  }

  return {
    ok: true,
    dataUrl: `data:${contentType};base64,${btoa(binary)}`,
  };
}