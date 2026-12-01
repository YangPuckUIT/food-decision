const crypto = require("node:crypto");
const ApiError = require("../utils/ApiError");

// Admin routes are locked with one shared key (ADMIN_KEY in .env).
// The admin page sends it in the "X-Admin-Key" header. There are no user accounts.
function requireAdmin(req, res, next) {
    const expected = process.env.ADMIN_KEY;
    if (!expected) {
        return next(new ApiError(503, "ADMIN_DISABLED", "Admin is turned off: ADMIN_KEY is not set on the server."));
    }
    const given = req.get("x-admin-key") || "";
    // Compare hashes in constant time, so the key cannot be guessed from response times.
    const hash = value => crypto.createHash("sha256").update(value).digest();
    if (!crypto.timingSafeEqual(hash(given), hash(expected))) {
        return next(new ApiError(401, "UNAUTHORIZED", "Wrong admin key."));
    }
    return next();
}

module.exports = requireAdmin;
