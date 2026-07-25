const fs = require('fs');


const randId = Math.floor(Math.random() * 1000000);
const adminEmail = `admin${randId}@test.com`;
const password = `password123`;

const collection = {
  info: {
    name: "Ecommerce E2E Core Flow",
    schema: "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
  },
  variable: [
    { key: "baseUrl", value: "http://localhost:5000" }
  ],
  item: [
    {
      name: "1. Register User",
      event: [
        {
          listen: "test",
          script: {
            exec: [
              "pm.test('Status code is 201', function () { pm.response.to.have.status(201); });"
            ]
          }
        }
      ],
      request: {
        method: "POST",
        header: [{ key: "Content-Type", value: "application/json" }],
        url: { raw: "{{baseUrl}}/api/users", host: ["{{baseUrl}}"], path: ["api", "users"] },
        body: { mode: "raw", raw: JSON.stringify({ userName: "Admin User " + randId, userEmail: adminEmail, userPassword: password }) }
      }
    },
    {
      name: "2. Login User",
      event: [
        {
          listen: "test",
          script: {
            exec: [
              "pm.test('Login Successful', function () { pm.response.to.have.status(200); });",
              "var jsonData = pm.response.json();",
              "pm.environment.set('token', jsonData.data.accessToken);",
              "pm.environment.set('userId', jsonData.data.user._id);"
            ]
          }
        }
      ],
      request: {
        method: "POST",
        header: [{ key: "Content-Type", value: "application/json" }],
        url: { raw: "{{baseUrl}}/api/users/login", host: ["{{baseUrl}}"], path: ["api", "users", "login"] },
        body: { mode: "raw", raw: JSON.stringify({ userEmail: adminEmail, userPassword: password }) }
      }
    },
    {
      name: "3. Promote to Admin (Bypass)",
      // Note: We can't actually promote a new user to admin without an existing admin token.
      // So let's login with the predefined Seed Admin instead!
      event: [
        {
          listen: "test",
          script: {
            exec: [
              "pm.test('Login Successful', function () { pm.response.to.have.status(200); });",
              "var jsonData = pm.response.json();",
              "pm.environment.set('token', jsonData.data.accessToken);",
              "pm.environment.set('userId', jsonData.data.user._id);"
            ]
          }
        }
      ],
      request: {
        method: "POST",
        header: [{ key: "Content-Type", value: "application/json" }],
        url: { raw: "{{baseUrl}}/api/users/login", host: ["{{baseUrl}}"], path: ["api", "users", "login"] },
        body: { mode: "raw", raw: JSON.stringify({ userEmail: "admin@test.com", userPassword: "password123" }) }
      }
    },
    {
      name: "4. Create Category",
      event: [
        {
          listen: "test",
          script: {
            exec: [
              "pm.test('Category created', function () { pm.response.to.have.status(201); });",
              "var jsonData = pm.response.json();",
              "pm.environment.set('categoryId', jsonData.data._id);"
            ]
          }
        }
      ],
      request: {
        method: "POST",
        header: [
          { key: "Content-Type", value: "application/json" },
          { key: "Authorization", value: "Bearer {{token}}" }
        ],
        url: { raw: "{{baseUrl}}/api/categories", host: ["{{baseUrl}}"], path: ["api", "categories"] },
        body: { mode: "raw", raw: JSON.stringify({ categoryName: "Electronics " + randId, categoryDescription: "Devices", categoryImage: "http://image.com/img.png" }) }
      }
    },
    {
      name: "5. Create Brand",
      event: [
        {
          listen: "test",
          script: {
            exec: [
              "pm.test('Brand created', function () { pm.response.to.have.status(201); });",
              "var jsonData = pm.response.json();",
              "pm.environment.set('brandId', jsonData.data._id);"
            ]
          }
        }
      ],
      request: {
        method: "POST",
        header: [
          { key: "Content-Type", value: "application/json" },
          { key: "Authorization", value: "Bearer {{token}}" }
        ],
        url: { raw: "{{baseUrl}}/api/brands", host: ["{{baseUrl}}"], path: ["api", "brands"] },
        body: { mode: "raw", raw: JSON.stringify({ brandName: "Samsung " + randId }) }
      }
    },
    {
      name: "6. Create Color",
      event: [
        {
          listen: "test",
          script: {
            exec: [
              "pm.test('Color created', function () { pm.response.to.have.status(201); });",
              "var jsonData = pm.response.json();",
              "pm.environment.set('colorId', jsonData.data._id);"
            ]
          }
        }
      ],
      request: {
        method: "POST",
        header: [
          { key: "Content-Type", value: "application/json" },
          { key: "Authorization", value: "Bearer {{token}}" }
        ],
        url: { raw: "{{baseUrl}}/api/colors", host: ["{{baseUrl}}"], path: ["api", "colors"] },
        body: { mode: "raw", raw: JSON.stringify({ productColorName: "Red " + randId, hexCode: "#FF0000" }) }
      }
    },
    {
      name: "7. Create Size",
      event: [
        {
          listen: "test",
          script: {
            exec: [
              "pm.test('Size created', function () { pm.response.to.have.status(201); });",
              "var jsonData = pm.response.json();",
              "pm.environment.set('sizeId', jsonData.data._id);"
            ]
          }
        }
      ],
      request: {
        method: "POST",
        header: [
          { key: "Content-Type", value: "application/json" },
          { key: "Authorization", value: "Bearer {{token}}" }
        ],
        url: { raw: "{{baseUrl}}/api/sizes", host: ["{{baseUrl}}"], path: ["api", "sizes"] },
        body: { mode: "raw", raw: JSON.stringify({ sizeName: "XL " + randId }) }
      }
    },
    {
      name: "8. Create Product",
      event: [
        {
          listen: "test",
          script: {
            exec: [
              "pm.test('Product created', function () { pm.response.to.have.status(201); });",
              "var jsonData = pm.response.json();",
              "pm.environment.set('productId', jsonData.data._id);"
            ]
          }
        }
      ],
      request: {
        method: "POST",
        header: [
          { key: "Content-Type", value: "application/json" },
          { key: "Authorization", value: "Bearer {{token}}" }
        ],
        url: { raw: "{{baseUrl}}/api/products", host: ["{{baseUrl}}"], path: ["api", "products"] },
        body: { mode: "raw", raw: JSON.stringify({
            productName: "Test Product " + randId,
            productDescription: "Testing E2E",
            categoryId: "{{categoryId}}",
            brandId: "{{brandId}}",
            productImages: [{ url: "http://example.com/image.jpg", altText: "img" }]
        }) }
      }
    },
    {
      name: "9. Add Product Variant",
      event: [
        {
          listen: "test",
          script: {
            exec: [
              "pm.test('Variant created', function () { pm.response.to.have.status(201); });",
              "var jsonData = pm.response.json();",
              "pm.environment.set('variantId', jsonData.data._id);"
            ]
          }
        }
      ],
      request: {
        method: "POST",
        header: [
          { key: "Content-Type", value: "application/json" },
          { key: "Authorization", value: "Bearer {{token}}" }
        ],
        url: { raw: "{{baseUrl}}/api/productVariants", host: ["{{baseUrl}}"], path: ["api", "productVariants"] },
        body: { mode: "raw", raw: JSON.stringify({
            productId: "{{productId}}",
            colorId: "{{colorId}}",
            sizeId: "{{sizeId}}",
            stockQuantity: 100,
            variantPrice: 50.00,
            sku: "SKU-" + randId
        }) }
      }
    },
    {
      name: "10. Add to Cart",
      event: [
        {
          listen: "test",
          script: {
            exec: [
              "pm.test('Added to cart', function () { pm.response.to.have.status(201); });"
            ]
          }
        }
      ],
      request: {
        method: "POST",
        header: [
          { key: "Content-Type", value: "application/json" },
          { key: "Authorization", value: "Bearer {{token}}" }
        ],
        url: { raw: "{{baseUrl}}/api/carts", host: ["{{baseUrl}}"], path: ["api", "carts"] },
        body: { mode: "raw", raw: JSON.stringify({
            products: [
                {
                    productId: "{{productId}}",
                    productVariantStockId: "{{variantId}}",
                    quantityOrderedByUser: 2
                }
            ]
        }) }
      }
    },
    {
      name: "11. Checkout / Create Order",
      event: [
        {
          listen: "test",
          script: {
            exec: [
              "pm.test('Order created', function () { pm.response.to.have.status(201); });",
              "var jsonData = pm.response.json();",
              "pm.environment.set('orderId', jsonData.data._id);"
            ]
          }
        }
      ],
      request: {
        method: "POST",
        header: [
          { key: "Content-Type", value: "application/json" },
          { key: "Authorization", value: "Bearer {{token}}" }
        ],
        url: { raw: "{{baseUrl}}/api/orders", host: ["{{baseUrl}}"], path: ["api", "orders"] },
        body: { mode: "raw", raw: JSON.stringify({
            paymentMethod: "Stripe",
            shippingAddress: {
                userName: "John Doe",
                phone: "1234567890",
                street: "Test St",
                city: "Test City",
                state: "TS",
                country: "Testland",
                zipcode: "12345"
            }
        }) }
      }
    }
  ]
};

const { execSync } = require('child_process');
fs.writeFileSync('e2e_collection.json', JSON.stringify(collection, null, 2));
console.log('Saved e2e_collection.json. Running Newman CLI...');

try {
    execSync('npx newman run e2e_collection.json --reporters cli,json --reporter-json-export newman_results.json', { stdio: 'inherit' });
    console.log('Collection run complete!');
} catch (err) {
    console.error('Newman run failed');
    process.exit(1);
}
