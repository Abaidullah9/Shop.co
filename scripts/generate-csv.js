const fs = require('fs');

const products = [
  {
    name: "Classic White Oxford Shirt",
    description: "A timeless white oxford shirt crafted from 100% premium cotton.",
    category: "Shirts",
    brand: "Ralph Lauren",
    style: "Formal",
    isNewArrival: "true",
    variants: [
      { colorName: "White", colorHex: "#FFFFFF", image: "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=800", skuPrefix: "RL-OXWHT", price: 29.99 },
      { colorName: "Navy Blue", colorHex: "#1B3A6B", image: "https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?w=800", skuPrefix: "RL-OXNAV", price: 29.99 }
    ]
  },
  {
    name: "Urban Slim Fit Chinos",
    description: "Modern slim-fit chinos made from a comfortable cotton-stretch blend.",
    category: "Pants",
    brand: "Levi's",
    style: "Casual",
    isNewArrival: "false",
    variants: [
      { colorName: "Khaki", colorHex: "#C3A87A", image: "https://images.unsplash.com/photo-1473966968600-fa801b869a1a?w=800", skuPrefix: "LV-CHKHA", price: 34.50 },
      { colorName: "Olive Green", colorHex: "#4A5C3C", image: "https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?w=800", skuPrefix: "LV-CHOLV", price: 34.50 },
      { colorName: "Charcoal Gray", colorHex: "#4A4A4A", image: "https://images.unsplash.com/photo-1542272454315-4c01d7abdf4a?w=800", skuPrefix: "LV-CHCHA", price: 34.50 }
    ]
  },
  {
    name: "Pro-Fit Athletic Joggers",
    description: "High-performance joggers engineered for gym workouts and active lifestyles.",
    category: "Pants",
    brand: "Nike",
    style: "Gym",
    isNewArrival: "true",
    variants: [
      { colorName: "Jet Black", colorHex: "#0D0D0D", image: "https://images.unsplash.com/photo-1556821840-3a63f15732ce?w=800", skuPrefix: "NK-JGBLK", price: 39.99 },
      { colorName: "Dark Gray", colorHex: "#555555", image: "https://images.unsplash.com/photo-1594938298603-c8148c4dae35?w=800", skuPrefix: "NK-JGDGY", price: 39.99 }
    ]
  },
  {
    name: "Luxe Velvet Blazer",
    description: "A statement evening blazer in rich velvet fabric. Tailored silhouette.",
    category: "Jackets",
    brand: "Versace",
    style: "Party,Formal",
    isNewArrival: "true",
    variants: [
      { colorName: "Deep Burgundy", colorHex: "#800020", image: "https://images.unsplash.com/photo-1507679799987-c73779587ccf?w=800", skuPrefix: "VR-BLBUR", price: 149.00 },
      { colorName: "Midnight Black", colorHex: "#0A0A0A", image: "https://images.unsplash.com/photo-1585386959984-a4155224a1ad?w=800", skuPrefix: "VR-BLBLK", price: 149.00 }
    ]
  },
  {
    name: "Essential Crew-Neck Tee",
    description: "A wardrobe staple crafted from 180 GSM combed cotton.",
    category: "T-Shirts",
    brand: "H&M",
    style: "Casual",
    isNewArrival: "false",
    variants: [
      { colorName: "Pure White", colorHex: "#F5F5F5", image: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=800", skuPrefix: "HM-TEWHT", price: 12.99 },
      { colorName: "Jet Black", colorHex: "#0D0D0D", image: "https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?w=800", skuPrefix: "HM-TEBLK", price: 12.99 },
      { colorName: "Sky Blue", colorHex: "#87CEEB", image: "https://images.unsplash.com/photo-1562157873-818bc0726f68?w=800", skuPrefix: "HM-TESKY", price: 12.99 }
    ]
  },
  {
    name: "Skinny Stretch Jeans",
    description: "Our best-selling skinny jeans in a four-way stretch denim fabric.",
    category: "Jeans",
    brand: "Levi's",
    style: "Casual,Party",
    isNewArrival: "false",
    variants: [
      { colorName: "Indigo Blue", colorHex: "#3A5795", image: "https://images.unsplash.com/photo-1542272604-787c3835535d?w=800", skuPrefix: "LV-JNIND", price: 44.90 },
      { colorName: "Washed Black", colorHex: "#2C2C2C", image: "https://images.unsplash.com/photo-1475178626620-a4d074967452?w=800", skuPrefix: "LV-JNWBL", price: 44.90 }
    ]
  },
  {
    name: "Classic Denim Jacket",
    description: "A rugged, classic denim jacket perfect for layering. Made with durable cotton.",
    category: "Jackets",
    brand: "Levi's",
    style: "Casual",
    isNewArrival: "true",
    variants: [
      { colorName: "Light Wash", colorHex: "#A0B2C6", image: "https://images.unsplash.com/photo-1495105787522-5334e3ffa0efa?w=800", skuPrefix: "LV-DJLT", price: 55.00 },
      { colorName: "Dark Wash", colorHex: "#2A3439", image: "https://images.unsplash.com/photo-1576871337622-98d48d1cf531?w=800", skuPrefix: "LV-DJDK", price: 55.00 }
    ]
  },
  {
    name: "Vintage Graphic T-Shirt",
    description: "Soft cotton t-shirt with a vintage-inspired graphic print.",
    category: "T-Shirts",
    brand: "Zara",
    style: "Casual",
    isNewArrival: "false",
    variants: [
      { colorName: "Heather Gray", colorHex: "#9B9B9B", image: "https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?w=800", skuPrefix: "ZA-GRGRY", price: 18.50 },
      { colorName: "Faded Black", colorHex: "#2F2F2F", image: "https://images.unsplash.com/photo-1503341455253-b2e723bb3dbb?w=800", skuPrefix: "ZA-GRBLK", price: 18.50 }
    ]
  },
  {
    name: "Utility Cargo Pants",
    description: "Durable cargo pants with multiple functional pockets and a relaxed fit.",
    category: "Pants",
    brand: "Carhartt",
    style: "Casual",
    isNewArrival: "true",
    variants: [
      { colorName: "Desert Sand", colorHex: "#D4C4A8", image: "https://images.unsplash.com/photo-1517438476312-10d79c077509?w=800", skuPrefix: "CH-CGSND", price: 42.00 },
      { colorName: "Camo Green", colorHex: "#5B6E53", image: "https://images.unsplash.com/photo-1605022600390-071c6f969eb2?w=800", skuPrefix: "CH-CGCAM", price: 42.00 }
    ]
  },
  {
    name: "Premium Pique Polo",
    description: "Classic polo shirt made from breathable cotton pique fabric.",
    category: "Shirts",
    brand: "Polo Ralph Lauren",
    style: "Casual,Formal",
    isNewArrival: "false",
    variants: [
      { colorName: "Crimson Red", colorHex: "#990000", image: "https://images.unsplash.com/photo-1581655353564-df123a1eb820?w=800", skuPrefix: "PRL-PLRED", price: 34.99 },
      { colorName: "Forest Green", colorHex: "#228B22", image: "https://images.unsplash.com/photo-1586363104862-3a5e2ab60d99?w=800", skuPrefix: "PRL-PLGRN", price: 34.99 }
    ]
  },
  {
    name: "Lightweight Puffer Jacket",
    description: "Packable and warm puffer jacket, perfect for transitional weather.",
    category: "Jackets",
    brand: "The North Face",
    style: "Casual",
    isNewArrival: "true",
    variants: [
      { colorName: "Matte Black", colorHex: "#111111", image: "https://images.unsplash.com/photo-1545594861-3bef4369f76f?w=800", skuPrefix: "TNF-PFBLK", price: 89.99 },
      { colorName: "Electric Blue", colorHex: "#0000FF", image: "https://images.unsplash.com/photo-1559551409-dadc959f76b8?w=800", skuPrefix: "TNF-PFBLU", price: 89.99 }
    ]
  },
  {
    name: "Merino Wool V-Neck Sweater",
    description: "Soft and luxurious merino wool sweater with a classic v-neckline.",
    category: "Sweaters",
    brand: "Brooks Brothers",
    style: "Formal",
    isNewArrival: "false",
    variants: [
      { colorName: "Camel", colorHex: "#C19A6B", image: "https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?w=800", skuPrefix: "BB-SWCML", price: 49.99 },
      { colorName: "Navy Blue", colorHex: "#1B3A6B", image: "https://images.unsplash.com/photo-1611312449408-fcece27cdbb1?w=800", skuPrefix: "BB-SWNAV", price: 49.99 }
    ]
  },
  {
    name: "Distressed Denim Shorts",
    description: "Casual summer shorts with distressed details and frayed hems.",
    category: "Shorts",
    brand: "Hollister",
    style: "Casual",
    isNewArrival: "true",
    variants: [
      { colorName: "Light Blue", colorHex: "#ADD8E6", image: "https://images.unsplash.com/photo-1591195853828-11db59a44f6b?w=800", skuPrefix: "HL-DSLT", price: 29.50 },
      { colorName: "Acid Wash", colorHex: "#8B9DAA", image: "https://images.unsplash.com/photo-1565692154953-5abb1c44ae63?w=800", skuPrefix: "HL-DSACD", price: 29.50 }
    ]
  },
  {
    name: "Running Windbreaker",
    description: "Ultralight, water-resistant windbreaker jacket for outdoor runs.",
    category: "Jackets",
    brand: "Under Armour",
    style: "Gym",
    isNewArrival: "false",
    variants: [
      { colorName: "Neon Yellow", colorHex: "#FFFF33", image: "https://images.unsplash.com/photo-1544923246-77307dd270b9?w=800", skuPrefix: "UA-WBNYN", price: 45.00 },
      { colorName: "Silver Reflective", colorHex: "#C0C0C0", image: "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=800", skuPrefix: "UA-WBSLV", price: 45.00 }
    ]
  },
  {
    name: "Classic Linen Blend Shirt",
    description: "Breathable linen-cotton blend shirt for warm weather styling.",
    category: "Shirts",
    brand: "Tommy Hilfiger",
    style: "Casual",
    isNewArrival: "true",
    variants: [
      { colorName: "Beige", colorHex: "#F5F5DC", image: "https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?w=800", skuPrefix: "TH-LNBGE", price: 39.99 },
      { colorName: "Light Pink", colorHex: "#FFB6C1", image: "https://images.unsplash.com/photo-1598033129183-c4f50c736e10?w=800", skuPrefix: "TH-LNPKN", price: 39.99 }
    ]
  },
  {
    name: "Fleece Pullover Hoodie",
    description: "Cozy oversized fleece hoodie with a front kangaroo pocket.",
    category: "Sweatshirts",
    brand: "Champion",
    style: "Casual,Gym",
    isNewArrival: "false",
    variants: [
      { colorName: "Heather Grey", colorHex: "#808080", image: "https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=800", skuPrefix: "CH-HDGRY", price: 40.00 },
      { colorName: "Maroon", colorHex: "#800000", image: "https://images.unsplash.com/photo-1578768079052-aa76e52ff62e?w=800", skuPrefix: "CH-HDMRN", price: 40.00 }
    ]
  },
  {
    name: "Tailored Dress Trousers",
    description: "Elegant tailored trousers featuring a sharp crease and wool blend.",
    category: "Pants",
    brand: "Hugo Boss",
    style: "Formal",
    isNewArrival: "true",
    variants: [
      { colorName: "Navy", colorHex: "#000080", image: "https://images.unsplash.com/photo-1594938298603-c8148c4dae35?w=800", skuPrefix: "HB-TRNAV", price: 89.00 },
      { colorName: "Black", colorHex: "#000000", image: "https://images.unsplash.com/photo-1556821840-3a63f15732ce?w=800", skuPrefix: "HB-TRBLK", price: 89.00 }
    ]
  },
  {
    name: "Chunky Knit Cardigan",
    description: "Warm, chunky knit cardigan with a shawl collar and wooden buttons.",
    category: "Sweaters",
    brand: "American Eagle",
    style: "Casual",
    isNewArrival: "false",
    variants: [
      { colorName: "Oatmeal", colorHex: "#EAE0C8", image: "https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?w=800", skuPrefix: "AE-CDOAT", price: 54.50 },
      { colorName: "Olive", colorHex: "#808000", image: "https://images.unsplash.com/photo-1611312449408-fcece27cdbb1?w=800", skuPrefix: "AE-CDOLV", price: 54.50 }
    ]
  },
  {
    name: "Swim Trunks with Pattern",
    description: "Quick-drying swim trunks featuring a bold tropical pattern.",
    category: "Shorts",
    brand: "Quiksilver",
    style: "Casual",
    isNewArrival: "true",
    variants: [
      { colorName: "Tropical Blue", colorHex: "#00CED1", image: "https://images.unsplash.com/photo-1591195853828-11db59a44f6b?w=800", skuPrefix: "QS-SWBLU", price: 29.00 },
      { colorName: "Sunset Orange", colorHex: "#FD5E53", image: "https://images.unsplash.com/photo-1565692154953-5abb1c44ae63?w=800", skuPrefix: "QS-SWORG", price: 29.00 }
    ]
  },
  {
    name: "Tech Fleece Zip-Up",
    description: "Modern zip-up jacket made from lightweight tech fleece for optimal warmth.",
    category: "Jackets",
    brand: "Nike",
    style: "Gym,Casual",
    isNewArrival: "false",
    variants: [
      { colorName: "Black/Grey", colorHex: "#222222", image: "https://images.unsplash.com/photo-1544923246-77307dd270b9?w=800", skuPrefix: "NK-TFBG", price: 65.00 },
      { colorName: "Red/Black", colorHex: "#8B0000", image: "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=800", skuPrefix: "NK-TFRB", price: 65.00 }
    ]
  }
];

// Always use S, M, L, XL sizes for every product now
const ALL_SIZES = ["S", "M", "L", "XL"];

// The CSV header
let csvContent = 'productName,productDescription,category,brand,style,isNewArrival,colorName,colorHex,imageUrl,isPrimaryImage,sizeName,sku,variantPrice,stockQuantity\n';

products.forEach(product => {
  product.variants.forEach((variant, vIndex) => {
    const isPrimaryImage = vIndex === 0;

    ALL_SIZES.forEach(size => {
      const sku = `${variant.skuPrefix}-${size}`;
      const stock = Math.floor(Math.random() * 40) + 10;

      const row = [
        `"${product.name}"`,
        `"${product.description}"`,
        `"${product.category}"`,
        `"${product.brand}"`,
        `"${product.style}"`,
        product.isNewArrival,
        `"${variant.colorName}"`,
        `"${variant.colorHex}"`,
        `"${variant.image}"`,
        isPrimaryImage, // first variant size block gets primary image flag
        `"${size}"`,
        `"${sku}"`,
        variant.price,
        stock
      ];

      csvContent += row.join(',') + '\n';
    });
  });
});

fs.writeFileSync('scripts/products-import.csv', csvContent);
console.log('Successfully generated scripts/products-import.csv');
