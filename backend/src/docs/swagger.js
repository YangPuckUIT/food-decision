const swaggerJsdoc = require("swagger-jsdoc");

const errorResponse = (description, code) => ({
  description,
  content: {
    "application/json": {
      schema: { $ref: "#/components/schemas/Error" },
      example: {
        error: {
          code,
          message: "An error occurred.",
        },
      },
    },
  },
});

const foodResponse = {
  description: "Food returned successfully.",
  content: {
    "application/json": {
      schema: { $ref: "#/components/schemas/FoodEnvelope" },
    },
  },
};

const options = {
  definition: {
    openapi: "3.0.3",
    info: {
      title: "Food Decision API",
      version: "1.0.0",
      description:
        "REST API documentation for Food Decision. " +
        "Provides food management, random food selection, " +
        "gacha, recommendations, and group decision features.",
    },
    servers: [
      {
        url: "https://api.fooddecision.dev",
        description: "Production server",
      },
      {
        url: "http://localhost:3000",
        description: "Local development server",
      },
    ],
    tags: [
      { name: "System", description: "Server status and health checks" },
      { name: "Admin", description: "Admin authentication and access" },
      { name: "Foods", description: "Food catalog and management" },
      { name: "Gacha", description: "Random food selection by budget" },
      {
        name: "Recommendations",
        description: "Personalized food recommendations",
      },
      { name: "Group Decision", description: "Group food filtering" },
    ],
    components: {
      securitySchemes: {
        AdminKey: {
          type: "apiKey",
          in: "header",
          name: "X-Admin-Key",
          description: "Shared admin key configured through ADMIN_KEY.",
        },
      },
      schemas: {
        Error: {
          type: "object",
          properties: {
            error: {
              type: "object",
              properties: {
                code: { type: "string", example: "INVALID_INPUT" },
                message: {
                  type: "string",
                  example: "Invalid input: price",
                },
              },
              required: ["code", "message"],
            },
          },
          required: ["error"],
        },
        Food: {
          type: "object",
          properties: {
            _id: {
              type: "string",
              pattern: "^[a-fA-F0-9]{24}$",
              example: "665f1c2a9b1e8a0012345678",
            },
            name: {
              type: "string",
              minLength: 1,
              maxLength: 80,
              example: "Phở bò",
            },
            price: {
              type: "integer",
              minimum: 0,
              example: 55000,
            },
            category: {
              type: "string",
              enum: [
                "noodle-soup",
                "rice",
                "fast-food",
                "hotpot-grill",
                "street-snack",
                "other",
              ],
            },
            spicy: {
              type: "integer",
              enum: [0, 1, 2],
            },
            fullness: {
              type: "integer",
              enum: [1, 2, 3],
            },
            description: {
              type: "string",
              maxLength: 300,
            },
            calories: {
              type: "integer",
              minimum: 0,
              maximum: 5000,
            },
            cuisine: {
              type: "string",
              maxLength: 40,
              default: "Vietnamese",
            },
            meal: {
              type: "array",
              items: {
                type: "string",
                enum: ["Breakfast", "Lunch", "Dinner", "Snack"],
              },
            },
            tags: {
              type: "array",
              maxItems: 10,
              items: { type: "string", maxLength: 30 },
            },
            imageUrl: {
              type: "string",
              example: "/images/foods/pho-bo.jpg",
            },
          },
        },
        FoodEnvelope: {
          type: "object",
          properties: {
            data: { $ref: "#/components/schemas/Food" },
          },
        },
        FoodListEnvelope: {
          type: "object",
          properties: {
            data: {
              type: "array",
              items: { $ref: "#/components/schemas/Food" },
            },
          },
        },
        FoodInput: {
          type: "object",
          required: [
            "name",
            "price",
            "category",
            "spicy",
            "fullness",
            "description",
            "calories",
          ],
          properties: {
            name: { type: "string", minLength: 1, maxLength: 80 },
            price: {
              type: "integer",
              minimum: 1000,
              maximum: 5000000,
            },
            category: {
              type: "string",
              enum: [
                "noodle-soup",
                "rice",
                "fast-food",
                "hotpot-grill",
                "street-snack",
                "other",
              ],
            },
            spicy: { type: "integer", enum: [0, 1, 2] },
            fullness: { type: "integer", enum: [1, 2, 3] },
            description: { type: "string", minLength: 1, maxLength: 300 },
            calories: { type: "integer", minimum: 0, maximum: 5000 },
            cuisine: { type: "string", maxLength: 40, default: "Vietnamese" },
            meal: {
              type: "array",
              items: {
                type: "string",
                enum: ["Breakfast", "Lunch", "Dinner", "Snack"],
              },
            },
            tags: {
              type: "array",
              maxItems: 10,
              items: { type: "string", maxLength: 30 },
            },
            imageUrl: {
              type: "string",
              example: "/images/foods/bun-cha.jpg",
            },
          },
        },
        RecommendationInput: {
          type: "object",
          required: ["budget", "categories", "spicy", "fullness"],
          properties: {
            budget: {
              type: "integer",
              minimum: 20000,
              maximum: 300000,
              example: 100000,
            },
            categories: {
              type: "array",
              items: { type: "string" },
              example: ["noodle-soup"],
            },
            spicy: { type: "integer", enum: [0, 1, 2] },
            fullness: { type: "integer", enum: [1, 2, 3] },
          },
        },
        RecommendationResult: {
          type: "object",
          properties: {
            food: { $ref: "#/components/schemas/Food" },
            score: { type: "integer", example: 100 },
            reasons: {
              type: "array",
              items: { type: "string" },
            },
            reasonDetails: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  code: { type: "string" },
                  points: { type: "integer" },
                  message: { type: "string" },
                },
              },
            },
          },
        },
        RecommendationEnvelope: {
          type: "object",
          properties: {
            data: {
              type: "array",
              maxItems: 3,
              items: {
                $ref: "#/components/schemas/RecommendationResult",
              },
            },
          },
        },
        GroupDecisionInput: {
          type: "object",
          required: ["foodIds", "budget"],
          properties: {
            foodIds: {
              type: "array",
              minItems: 2,
              maxItems: 12,
              uniqueItems: true,
              items: {
                type: "string",
                pattern: "^[a-fA-F0-9]{24}$",
              },
            },
            budget: {
              type: "integer",
              minimum: 20000,
              maximum: 300000,
            },
            noSpicy: {
              type: "boolean",
              default: false,
            },
            avoidCategories: {
              type: "array",
              items: { type: "string" },
            },
          },
        },
        GroupDecisionEnvelope: {
          type: "object",
          properties: {
            data: {
              type: "object",
              properties: {
                finalists: {
                  type: "array",
                  items: { $ref: "#/components/schemas/Food" },
                },
                eliminated: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      food: { $ref: "#/components/schemas/Food" },
                      reason: {
                        type: "string",
                        enum: ["OVER_BUDGET", "TOO_SPICY", "AVOIDED_CATEGORY"],
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    paths: {
      "/": {
        get: {
          tags: ["System"],
          summary: "Check server status",
          responses: {
            200: {
              description: "Server is running.",
              content: {
                "text/html": {
                  schema: { type: "string" },
                  example: "Food Decision API is running!",
                },
              },
            },
          },
        },
      },
      "/api/health": {
        get: {
          tags: ["System"],
          summary: "Health check",
          responses: {
            200: {
              description: "Server is healthy.",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      status: { type: "string", example: "ok" },
                    },
                  },
                },
              },
            },
          },
        },
      },
      "/api/admin/check": {
        get: {
          tags: ["Admin"],
          summary: "Verify admin key",
          security: [{ AdminKey: [] }],
          responses: {
            200: {
              description: "Admin key is valid.",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      data: {
                        type: "object",
                        properties: {
                          ok: { type: "boolean", example: true },
                        },
                      },
                    },
                  },
                },
              },
            },
            401: errorResponse("Missing or invalid admin key.", "UNAUTHORIZED"),
            503: errorResponse("Admin access is disabled.", "ADMIN_DISABLED"),
          },
        },
      },
      "/api/foods": {
        get: {
          tags: ["Foods"],
          summary: "Get all foods",
          responses: {
            200: {
              description: "Food list returned successfully.",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/FoodListEnvelope" },
                },
              },
            },
            500: errorResponse(
              "Unexpected server error.",
              "INTERNAL_SERVER_ERROR",
            ),
          },
        },
        post: {
          tags: ["Foods"],
          summary: "Create a food",
          security: [{ AdminKey: [] }],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/FoodInput" },
                example: {
                  name: "Bún chả",
                  price: 60000,
                  category: "noodle-soup",
                  spicy: 1,
                  fullness: 2,
                  description: "Bún chả nướng than hoa, nước chấm chua ngọt.",
                  calories: 600,
                  meal: ["Lunch"],
                  tags: ["grilled", "pork"],
                  imageUrl: "/images/foods/bun-cha.jpg",
                },
              },
            },
          },
          responses: {
            201: foodResponse,
            400: errorResponse("Invalid food input.", "INVALID_INPUT"),
            401: errorResponse("Missing or invalid admin key.", "UNAUTHORIZED"),
            409: errorResponse("Food name already exists.", "DUPLICATE_FOOD"),
            503: errorResponse("Admin access is disabled.", "ADMIN_DISABLED"),
          },
        },
      },
      "/api/foods/random": {
        get: {
          tags: ["Foods"],
          summary: "Get a random food with filters",
          parameters: [
            {
              name: "cuisine",
              in: "query",
              schema: { type: "array", items: { type: "string" } },
              style: "form",
              explode: true,
              description:
                "Filter by cuisine. Supports repeated or comma-separated values.",
            },
            {
              name: "meal",
              in: "query",
              schema: { type: "array", items: { type: "string" } },
              style: "form",
              explode: true,
              description: "Match any specified meal.",
            },
            {
              name: "tags",
              in: "query",
              schema: { type: "array", items: { type: "string" } },
              style: "form",
              explode: true,
              description: "Match any specified tag.",
            },
            {
              name: "maxPrice",
              in: "query",
              schema: { type: "integer", minimum: 0 },
            },
            {
              name: "maxCalories",
              in: "query",
              schema: { type: "integer", minimum: 0 },
            },
            {
              name: "excludeId",
              in: "query",
              schema: {
                type: "string",
                pattern: "^[a-fA-F0-9]{24}$",
              },
              description: "Exclude a food by its MongoDB ObjectId.",
            },
          ],
          responses: {
            200: foodResponse,
            400: errorResponse(
              "Invalid filter or excludeId.",
              "INVALID_FILTER",
            ),
            404: errorResponse("No matching food found.", "FOOD_NOT_FOUND"),
            500: errorResponse(
              "Unexpected server error.",
              "INTERNAL_SERVER_ERROR",
            ),
          },
        },
      },
      "/api/foods/{id}": {
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: {
              type: "string",
              pattern: "^[a-fA-F0-9]{24}$",
            },
            description: "Food MongoDB ObjectId.",
          },
        ],
        get: {
          tags: ["Foods"],
          summary: "Get food details",
          responses: {
            200: foodResponse,
            400: errorResponse("Invalid food ID.", "INVALID_INPUT"),
            404: errorResponse("Food not found.", "FOOD_NOT_FOUND"),
          },
        },
        put: {
          tags: ["Foods"],
          summary: "Replace a food",
          security: [{ AdminKey: [] }],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/FoodInput" },
              },
            },
          },
          responses: {
            200: foodResponse,
            400: errorResponse("Invalid food input or ID.", "INVALID_INPUT"),
            401: errorResponse("Missing or invalid admin key.", "UNAUTHORIZED"),
            404: errorResponse("Food not found.", "FOOD_NOT_FOUND"),
            409: errorResponse("Food name already exists.", "DUPLICATE_FOOD"),
            503: errorResponse("Admin access is disabled.", "ADMIN_DISABLED"),
          },
        },
        delete: {
          tags: ["Foods"],
          summary: "Delete a food",
          security: [{ AdminKey: [] }],
          responses: {
            200: {
              description: "Food deleted successfully.",
              content: {
                "application/json": {
                  example: {
                    data: { _id: "665f1c2a9b1e8a0012345678" },
                  },
                },
              },
            },
            400: errorResponse("Invalid food ID.", "INVALID_INPUT"),
            401: errorResponse("Missing or invalid admin key.", "UNAUTHORIZED"),
            404: errorResponse("Food not found.", "FOOD_NOT_FOUND"),
            503: errorResponse("Admin access is disabled.", "ADMIN_DISABLED"),
          },
        },
      },
      "/api/gacha": {
        get: {
          tags: ["Gacha"],
          summary: "Draw a random food within budget",
          parameters: [
            {
              name: "budget",
              in: "query",
              required: true,
              schema: {
                type: "integer",
                minimum: 20000,
                maximum: 300000,
              },
              example: 80000,
            },
          ],
          responses: {
            200: foodResponse,
            400: errorResponse("Invalid budget.", "INVALID_INPUT"),
            404: errorResponse(
              "No food within the specified budget.",
              "FOOD_NOT_FOUND",
            ),
          },
        },
      },
      "/api/recommendations": {
        post: {
          tags: ["Recommendations"],
          summary: "Get up to three food recommendations",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/RecommendationInput" },
                example: {
                  budget: 100000,
                  categories: ["noodle-soup"],
                  spicy: 1,
                  fullness: 2,
                },
              },
            },
          },
          responses: {
            200: {
              description: "Recommendations returned successfully.",
              content: {
                "application/json": {
                  schema: {
                    $ref: "#/components/schemas/RecommendationEnvelope",
                  },
                },
              },
            },
            400: errorResponse(
              "Invalid recommendation input.",
              "INVALID_INPUT",
            ),
          },
        },
      },
      "/api/group-decision": {
        post: {
          tags: ["Group Decision"],
          summary: "Filter food candidates for a group",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/GroupDecisionInput" },
                example: {
                  foodIds: [
                    "665f1c2a9b1e8a0012345678",
                    "665f1c2a9b1e8a0012345679",
                  ],
                  budget: 100000,
                  noSpicy: true,
                  avoidCategories: ["hotpot-grill"],
                },
              },
            },
          },
          responses: {
            200: {
              description: "Group decision results returned successfully.",
              content: {
                "application/json": {
                  schema: {
                    $ref: "#/components/schemas/GroupDecisionEnvelope",
                  },
                },
              },
            },
            400: errorResponse(
              "Invalid group decision input.",
              "INVALID_INPUT",
            ),
            409: errorResponse(
              "Food data is incomplete.",
              "INCOMPLETE_FOOD_DATA",
            ),
          },
        },
      },
    },
  },
  apis: [],
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = swaggerSpec;
