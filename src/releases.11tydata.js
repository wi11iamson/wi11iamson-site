// The release log page is built only when site.releaseLogLive is true (Jordan's yes), or for a
// private preview with RELEASE_LOG_PREVIEW=1. Until then it has no URL (permalink false), so llms.txt,
// which lists pages by URL, leaves it out; once it has one, llms.txt lists it.
export default {
  eleventyComputed: {
    permalink: (data) => (data.site.releaseLogLive || process.env.RELEASE_LOG_PREVIEW === "1") ? "/releases/" : false,
  },
};
