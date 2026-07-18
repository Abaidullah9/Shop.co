import * as fs from 'fs';

const API_BASE_URL = "http://localhost:3000/api/v1";

// We define sample bodies for POST/PATCH for each model.
// To make interconnected tests work, we use Postman variables and test scripts to extract IDs.
const resources = [
  {
    name: "Action",
    path: "actions",
    createBody: { actionName: "manage_users", actionDescription: "Can manage users" }
  },
  {
    name: "Role",
    path: "roles",
    createBody: { roleName: "super_admin", roleAction: ["{{actionId}}"] },
    extractId: "roleId"
  },
  {
    name: "User",
    path: "users",
    // Users are usually created via auth/register, but if there's a generic POST we can use it
    createBody: { name: "John Doe", email: "john@example.com", password: "password123", confirmPassword: "password123" },
    extractId: "userId"
  },
  {
    name: "Category",
    path: "categories",
    createBody: { categoryName: "Electronics", categoryDescription: "Gadgets and more" },
    extractId: "categoryId"
  },
  {
    name: "Brand",
    path: "brands",
    createBody: { brandName: "TechCorp", brandDescription: "Leading tech brand" },
    extractId: "brandId"
  },
  {
    name: "Color",
    path: "colors",
    createBody: { colorName: "Midnight Black", colorHex: "#000000" },
    extractId: "colorId"
  },
  {
    name: "Size",
    path: "sizes",
    createBody: { sizeName: "XL", sizeDescription: "Extra Large" },
    extractId: "sizeId"
  },
  {
    name: "Product",
    path: "products",
    createBody: { 
      productName: "Smartphone", 
      productDescription: "A great phone", 
      categoryId: "{{categoryId}}", 
      brandId: "{{brandId}}" 
    },
    extractId: "productId"
  },
  {
    name: "ProductVariant",
    path: "productVariants",
    createBody: {
      productId: "{{productId}}",
      colorId: "{{colorId}}",
      sizeId: "{{sizeId}}",
      stockQuantity: 100,
      price: 599.99,
      images: ["img1.jpg"]
    },
    extractId: "variantId"
  },
  {
    name: "Cart",
    path: "carts",
    createBody: {
      userId: "{{userId}}",
      products: [
        {
          productId: "{{productId}}",
          productVariantStockId: "{{variantId}}",
          productName: "Smartphone",
          productImage: "img1.jpg",
          colorName: "Midnight Black",
          sizeName: "XL",
          variantPrice: 599.99,
          quantityOrderedByUser: 1,
          subtotal: 599.99
        }
      ]
    },
    extractId: "cartId"
  },
  {
    name: "Coupon",
    path: "coupons",
    createBody: {
      couponCode: "SAVE10",
      discount: 10,
      couponType: "percentage",
      startDate: new Date().toISOString(),
      expiryDate: new Date(Date.now() + 86400000).toISOString(),
      isActive: true
    },
    extractId: "couponId"
  },
  {
    name: "Order",
    path: "orders",
    createBody: {
      shippingAddress: {
        userName: "John Doe",
        phone: "1234567890",
        street: "123 Main St",
        city: "Tech City",
        state: "CA",
        country: "USA",
        zipcode: "90001"
      },
      paymentMethod: "credit_card",
      couponCode: "SAVE10"
    },
    extractId: "orderId"
  },
  {
    name: "Payment",
    path: "payments",
    createBody: {
      orderId: "{{orderId}}",
      paymentMethod: "credit_card",
      paymentStatus: "completed",
      amount: 539.99
    },
    extractId: "paymentId"
  },
  {
    name: "Review",
    path: "reviews",
    createBody: {
      userId: "{{userId}}",
      productId: "{{productId}}",
      rating: 5,
      reviewText: "Excellent product!"
    },
    extractId: "reviewId"
  },
  {
    name: "Sale",
    path: "sales",
    createBody: {
      saleName: "Summer Sale",
      discountType: "percentage",
      discountValue: 15,
      applyOn: "category",
      categoryIds: ["{{categoryId}}"],
      startDate: new Date().toISOString(),
      endDate: new Date(Date.now() + 86400000).toISOString(),
      isActive: true
    },
    extractId: "saleId"
  },
  {
    name: "ShippingAddress",
    path: "shipping-addresses",
    createBody: {
      userId: "{{userId}}",
      userName: "John Doe",
      phone: "1234567890",
      street: "123 Main St",
      city: "Tech City",
      state: "CA",
      country: "USA",
      zipcode: "90001"
    },
    extractId: "shippingAddressId"
  }
];

const collection = {
  info: {
    name: "E-Commerce Full API Collection",
    schema: "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
  },
  variable: [
    { key: "baseUrl", value: API_BASE_URL },
    { key: "token", value: "" },
    ...resources.filter(r => r.extractId).map(r => ({ key: r.extractId, value: "" }))
  ],
  item: [] as any[]
};

// Auth section
collection.item.push({
  name: "Authentication",
  item: [
    {
      name: "Register",
      request: {
        method: "POST",
        header: [{ key: "Content-Type", value: "application/json" }],
        url: { raw: "{{baseUrl}}/users/register", host: ["{{baseUrl}}"], path: ["users", "register"] },
        body: { mode: "raw", raw: JSON.stringify({ name: "Admin", email: "admin@example.com", password: "password123", confirmPassword: "password123" }, null, 2) }
      }
    },
    {
      name: "Login",
      request: {
        method: "POST",
        header: [{ key: "Content-Type", value: "application/json" }],
        url: { raw: "{{baseUrl}}/users/login", host: ["{{baseUrl}}"], path: ["users", "login"] },
        body: { mode: "raw", raw: JSON.stringify({ email: "admin@example.com", password: "password123" }, null, 2) }
      },
      event: [
        {
          listen: "test",
          script: {
            exec: [
              "if (pm.response.code === 200 || pm.response.code === 201) {",
              "  var jsonData = pm.response.json();",
              "  pm.environment.set('token', jsonData.data?.token || jsonData.token || jsonData.accessToken || '');",
              "}"
            ]
          }
        }
      ]
    }
  ]
});

// Resources
resources.forEach(res => {
  const singular = res.name;
  const idVar = res.extractId || "id";

  const folder = {
    name: res.name,
    item: [
      {
        name: `Create ${singular}`,
        request: {
          method: "POST",
          header: [
            { key: "Authorization", value: "Bearer {{token}}" },
            { key: "Content-Type", value: "application/json" }
          ],
          url: { raw: `{{baseUrl}}/${res.path}`, host: ["{{baseUrl}}"], path: [res.path] },
          body: { mode: "raw", raw: JSON.stringify(res.createBody, null, 2) }
        },
        event: res.extractId ? [
          {
            listen: "test",
            script: {
              exec: [
                "if (pm.response.code === 200 || pm.response.code === 201) {",
                "  var jsonData = pm.response.json();",
                `  var id = jsonData.data?._id || jsonData._id;`,
                `  if (id) pm.environment.set('${res.extractId}', id);`,
                "}"
              ]
            }
          }
        ] : []
      },
      {
        name: `Get all ${res.name}`,
        request: {
          method: "GET",
          header: [{ key: "Authorization", value: "Bearer {{token}}" }],
          url: { raw: `{{baseUrl}}/${res.path}`, host: ["{{baseUrl}}"], path: [res.path] }
        }
      },
      {
        name: `Get ${singular} by ID`,
        request: {
          method: "GET",
          header: [{ key: "Authorization", value: "Bearer {{token}}" }],
          url: { raw: `{{baseUrl}}/${res.path}/{{${idVar}}}`, host: ["{{baseUrl}}"], path: [res.path, `{{${idVar}}}`] }
        }
      },
      {
        name: `Update ${singular}`,
        request: {
          method: "PATCH",
          header: [
            { key: "Authorization", value: "Bearer {{token}}" },
            { key: "Content-Type", value: "application/json" }
          ],
          url: { raw: `{{baseUrl}}/${res.path}/{{${idVar}}}`, host: ["{{baseUrl}}"], path: [res.path, `{{${idVar}}}`] },
          body: { mode: "raw", raw: "{}" }
        }
      },
      {
        name: `Delete ${singular}`,
        request: {
          method: "DELETE",
          header: [{ key: "Authorization", value: "Bearer {{token}}" }],
          url: { raw: `{{baseUrl}}/${res.path}/{{${idVar}}}`, host: ["{{baseUrl}}"], path: [res.path, `{{${idVar}}}`] }
        }
      }
    ]
  };

  collection.item.push(folder);
});

fs.mkdirSync("scripts", { recursive: true });
fs.writeFileSync("scripts/postman_collection.json", JSON.stringify(collection, null, 2));
console.log("Collection successfully written to scripts/postman_collection.json");
