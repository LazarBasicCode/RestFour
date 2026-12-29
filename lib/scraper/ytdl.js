const axios = require("axios");

const YOUTUBE_ID_REGEX =
  /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?|shorts)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/;

function extractVideoId(url) {
  return String(url || "").match(YOUTUBE_ID_REGEX)?.[1] || null;
}

async function fetchFromInnerTube(videoId, isVideo) {
  const { data } = await axios.post(
    "https://www.youtube.com/youtubei/v1/player",
    {
      videoId,
      context: {
        client: {
          clientName: "ANDROID_VR",
          clientVersion: "1.60.19",
          deviceMake: "Oculus",
          deviceModel: "Quest 3",
          osName: "Android",
          osVersion: "12L",
          androidSdkVersion: 32,
          hl: "en",
          gl: "US",
        },
      },
    },
    {
      timeout: 15000,
      headers: {
        "Content-Type": "application/json",
        "User-Agent":
          "com.google.android.apps.youtube.vr.oculus/1.60.19 (Linux; U; Android 12L; eureka-user Build/SQ3A.220605.009.A1) gzip",
      },
    },
  );

  if (data?.playabilityStatus?.status !== "OK") {
    throw new Error(data?.playabilityStatus?.reason || "Video tidak dapat diputar.");
  }

  const title = data?.videoDetails?.title || "YouTube";
  const formats = data?.streamingData?.formats || [];
  const adaptive = data?.streamingData?.adaptiveFormats || [];

  let chosen = null;
  if (isVideo) {
    const mp4Formats = formats
      .filter((f) => f.url && String(f.mimeType || "").includes("video/mp4"))
      .sort((a, b) => (b.height || 0) - (a.height || 0));
    chosen = mp4Formats[0] || formats.find((f) => f.url);
  } else {
    const audioFormats = adaptive
      .filter((f) => f.url && String(f.mimeType || "").startsWith("audio/"))
      .sort((a, b) => (b.bitrate || 0) - (a.bitrate || 0));
    chosen = audioFormats[0] || formats.find((f) => f.url);
  }

  if (!chosen?.url) throw new Error("Stream tidak ditemukan.");
  return { title, dl: chosen.url };
}

async function fetchFromInvidious(videoId, isVideo) {
  const { data } = await axios.get(`https://yt.omada.cafe/api/v1/videos/${videoId}`, {
    timeout: 15000,
  });
  const title = data?.title || "YouTube";
  const formats = data?.formatStreams || [];
  const adaptive = data?.adaptiveFormats || [];

  let chosen = null;
  if (isVideo) {
    const mp4Formats = formats
      .filter((f) => f.url && String(f.type || "").includes("video/mp4"))
      .sort((a, b) => parseInt(b.qualityLabel || "0", 10) - parseInt(a.qualityLabel || "0", 10));
    chosen = mp4Formats[0] || formats.find((f) => f.url);
  } else {
    const audioFormats = adaptive
      .filter((f) => f.url && String(f.type || "").startsWith("audio/"))
      .sort((a, b) => Number(b.bitrate || 0) - Number(a.bitrate || 0));
    chosen = audioFormats[0] || formats.find((f) => f.url);
  }

  if (!chosen?.url) throw new Error("Stream tidak ditemukan.");
  return { title, dl: chosen.url };
}

/**
 * Mengambil stream YouTube langsung lewat InnerTube API dengan fallback ke Invidious.
 * @param {string} url
 * @param {'mp3'|'mp4'|'audio'|'video'} format
 */
async function ytdl(url, format = "mp3") {
  try {
    const videoId = extractVideoId(url);
    if (!videoId) {
      return {
        status: false,
        mess: "Format URL tidak dikenali atau bukan link YouTube yang valid.",
      };
    }

    const isVideo = ["mp4", "video"].includes(String(format || "mp3").toLowerCase());

    try {
      const res = await fetchFromInnerTube(videoId, isVideo);
      return { status: true, ...res };
    } catch (_) {
      const res = await fetchFromInvidious(videoId, isVideo);
      return { status: true, ...res };
    }
  } catch (e) {
    return { status: false, mess: `System Error: ${e.message}` };
  }
}

class Youtube {
  constructor() {
    this.CREATED_BY = "Ditzzy";
    this.NOTE = "Thank you for using this scrape";
  }

  wrapResponse(data) {
    return {
      created_by: this.CREATED_BY,
      note: this.NOTE,
      results: data,
    };
  }

  async download(url, format = "audio") {
    const outputFormat = ["video", "mp4"].includes(
      String(format || "audio").toLowerCase(),
    )
      ? "mp4"
      : "mp3";
    const result = await ytdl(url, outputFormat);

    if (!result?.status || !result?.dl) {
      throw new Error(result?.mess || "Gagal mengunduh konten YouTube");
    }

    return this.wrapResponse({
      title: result.title,
      download: result.dl,
      url: result.dl,
      format: outputFormat,
    });
  }
}

module.exports = ytdl;
module.exports.ytdl = ytdl;
module.exports.Youtube = Youtube;
