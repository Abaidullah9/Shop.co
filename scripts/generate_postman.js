const fs = require('fs');

const API_BASE_URL = "http://localhost:3000/api";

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
    createBody: { userName: "John Doe", userEmail: "john@example.com", userPassword: "password123", userRole: "{{roleId}}" },
    extractId: "userId"
  },
  {
    name: "Category",
    path: "categories",
    createBody: { categoryName: "Electronics", categoryDescription: "Gadgets and more", categoryImage: "https://example.com/category.jpg" },
    extractId: "categoryId"
  },
  {
    name: "Brand",
    path: "brands",
    createBody: { brandName: "TechCorp", brandDescription: "Leading tech brand", brandImage: "https://example.com/brand.jpg" },
    extractId: "brandId"
  },
  {
    name: "Color",
    path: "colors",
    createBody: { productColorName: "Midnight Black", hexCode: "#000000" },
    extractId: "colorId"
  },
  {
    name: "Size",
    path: "sizes",
    createBody: { sizeName: "XL", displayOrder: 1 },
    extractId: "sizeId"
  },
  {
    name: "Product",
    path: "products",
    createBody: { 
      productName: "Smartphone", 
      productDescription: "A great phone", 
      categoryId: "{{categoryId}}", 
      brandId: "{{brandId}}",
      productImages: [{ url: "https://example.com/product.jpg", isPrimary: true }]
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
      variantPrice: 599.99,
      sku: "SKU-12345"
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
      paidAmount: 539.99,
      transactionId: "TXN-123456789",
      paymentGateway: "stripe"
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
      reviewDetail: "Excellent product!"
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
    name: "E-Commerce Full API Collection (Final)",
    schema: "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
  },
  variable: [
    { key: "baseUrl", value: API_BASE_URL },
    { key: "token", value: "" },
    ...resources.filter(r => r.extractId).map(r => ({ key: r.extractId, value: "" }))
  ],
  item: []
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
        url: { raw: "{{baseUrl}}/users", host: ["{{baseUrl}}"], path: ["users"] },
        body: { mode: "raw", raw: JSON.stringify({ userName: "Admin", userEmail: "admin@example.com", userPassword: "password123", userRole: "{{roleId}}" }, null, 2) }
      }
    },
    {
      name: "Login",
      request: {
        method: "POST",
        header: [{ key: "Content-Type", value: "application/json" }],
        url: { raw: "{{baseUrl}}/users/login", host: ["{{baseUrl}}"], path: ["users", "login"] },
        body: { mode: "raw", raw: JSON.stringify({ userEmail: "admin@example.com", userPassword: "password123" }, null, 2) }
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
                `  var id = jsonData.data?._id || jsonData._id || jsonData.data?.id;`,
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
