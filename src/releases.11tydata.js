// The release log page is built only when site.releaseLogLive is true (Jordan's yes), or for a
// private preview with RELEASE_LOG_PREVIEW=1. Until then it has no URL and isn't in any listing.
export default {
  eleventyExcludeFromCollections: true,
  eleventyComputed: {
    permalink: (data) => (data.site.releaseLogLive || process.env.RELEASE_LOG_PREVIEW === "1") ? "/releases/" : false,
  },
};
