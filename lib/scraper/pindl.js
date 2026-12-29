const axios = require("axios");
const cheerio = require("cheerio");
const qs = require("qs");

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/132.0.0.0 Safari/537.36";

/**
 * Mengambil media Pinterest langsung dari halaman pin (video mp4 atau gambar HD).
 */
async function scrapePinterestDirect(pinUrl) {
  const { data: html } = await axios.get(pinUrl, {
    timeout: 15000,
    maxRedirects: 5,
    headers: {
      "User-Agent": UA,
      Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      "Accept-Language": "id,en;q=0.9",
    },
  });

  const $ = cheerio.load(html);
  const title =
    $('meta[property="og:title"]').attr("content")?.trim() ||
    $("title").text().trim() ||
    "Pinterest";
  const description =
    $('meta[property="og:description"]').attr("content")?.trim() || "-";

  const media = [];
  const mp4Matches = [...new Set(html.match(/https:\/\/v1\.pinimg\.com\/videos\/[^"'\s\\]+\.mp4/g) || [])];
  if (mp4Matches.length > 0) {
    mp4Matches.forEach((url) => {
      media.push({ type: "video", quality: "HD", extension: "MP4", url });
    });
  } else {
    const ogImage = $('meta[property="og:image"]').attr("content");
    if (ogImage) {
      const origUrl = ogImage.replace(/\/\d+x\//, "/originals/");
      media.push({ type: "image", quality: "Original", extension: "JPG", url: origUrl });
    }
  }

  if (!media.length) throw new Error("Media Pinterest tidak ditemukan");

  return {
    title,
    description,
    media,
  };
}

async function scrapePinterest(pinUrl) {
  try {
    return await scrapePinterestDirect(pinUrl);
  } catch (directErr) {
    try {
      const headers = {
        "User-Agent": UA,
        Accept: "*/*",
        "X-Requested-With": "XMLHttpRequest",
        Origin: "https://ilovepin.net",
        Referer: "https://ilovepin.net/id",
      };
      const mainPage = await axios.get("https://ilovepin.net/id", {
        headers: { "User-Agent": UA },
        timeout: 10000,
      });
      const cookieString = (mainPage.headers["set-cookie"] || []).join("; ");
      const { data } = await axios.post(
        "https://ilovepin.net/proxy.php",
        qs.stringify({ url: pinUrl }),
        {
          timeout: 10000,
          headers: {
            ...headers,
            "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
            Cookie: cookieString,
          },
        },
      );
      if (!data.api || data.api.status !== "OK") return null;
      const items = data.api.mediaItems || [];
      const media = items
        .filter((i) => i.type === "Video" || i.type === "Image")
        .map((i) => ({
          type: i.type === "Video" ? "video" : "image",
          quality: i.mediaQuality || "Original",
          extension: i.mediaExtension,
          size: i.mediaFileSize,
          url: i.mediaUrl,
        }));
      if (!media.length) return null;
      return {
        title: data.api.title || "Pinterest",
        description: data.api.description?.trim() || "-",
        media,
      };
    } catch (_) {
      return null;
    }
  }
}

module.exports = scrapePinterest;
