const express = require("express");
const path = require("path");
const cors = require("cors");
const decisionRoutes = require("./routes/decisionRoutes");
const foodRoutes = require("./routes/foodRoutes");
const gachaRoutes = require("./routes/gachaRoutes");
const ApiError = require("./utils/ApiError");
const requireAdmin = require("./middleware/requireAdmin");
const swaggerUi = require("swagger-ui-express");
const swaggerSpec = require("./docs/swagger");
const { check: checkAdmin } = require("./controllers/adminFoodController");

const app = express();

app.use(
  cors({
    origin: (
      process.env.CLIENT_ORIGINS ||
      "http://localhost:5173,http://127.0.0.1:5173"
    )
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean),
  }),
);

app.use(express.json());

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "../public/index.html"));
});

app.get("/api/health", (req, res) => res.json({ status: "ok" }));

// Swagger API Documentation
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

app.get("/api/admin/check", requireAdmin, checkAdmin);
app.use("/api/foods", foodRoutes);
app.use("/api/gacha", gachaRoutes);

app.use("/api", decisionRoutes);

// 404 handler - must remain last
app.use((req, res) =>
  res
    .status(404)
    .json({ error: { code: "ROUTE_NOT_FOUND", message: "Route not found." } }),
);

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error instanceof ApiError) {
    return res
      .status(error.status)
      .json({ error: { code: error.code, message: error.message } });
  }
  if (error.name === "ValidationError" || error.name === "CastError") {
    return res.status(400).json({
      error: {
        code: "INVALID_INPUT",
        message: `Invalid input: ${Object.keys(error.errors || {})[0] || error.path || "body"}`,
      },
    });
  }
  const malformed = error.type === "entity.parse.failed";
  const tooLarge = error.type === "entity.too.large";
  res.status(malformed ? 400 : tooLarge ? 413 : 500).json({
    error: {
      code: malformed || tooLarge ? "INVALID_INPUT" : "INTERNAL_SERVER_ERROR",
      message: malformed
        ? "Invalid input: JSON body"
        : tooLarge
          ? "Request body is too large."
          : "An unexpected server error occurred.",
    },
  });
});

module.exports = app;
