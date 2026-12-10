# Asokini পূর্ণাঙ্গ প্রজেক্ট রিপোর্ট

**পর্যালোচনার তারিখ:** ৯ ডিসেম্বর ২০২৬, বাংলাদেশ সময়  
**পরিধি:** `asokini-frontend` ও `asokini-backend` সোর্স, লোকাল ওয়েবসাইট, API এবং বর্তমান ডেভেলপমেন্ট ডেটা।

## ১. প্রজেক্টের বর্তমান অবস্থা

Asokini বাংলাদেশের ক্রেতাদের জন্য একটি বাংলা ও ইংরেজি ই-কমার্স স্টোর। ক্রেতারা পণ্য খুঁজে কার্টে রাখতে, ক্যাশ অন ডেলিভারিতে অর্ডার দিতে এবং অর্ডার নম্বর ও ফোন দিয়ে স্ট্যাটাস দেখতে পারেন। অ্যাডমিন প্যানেলে ক্যাটালগ, হোমপেজ, অর্ডার, ইনভয়েস ও বিক্রির রিপোর্ট পরিচালনার সুবিধা আছে।

লোকাল স্টোর ও API সচল পাওয়া গেছে। আলাদা টেস্ট schema-তে ব্রাউজার থেকে COD অর্ডার তৈরি করে অ্যাডমিন প্যানেলে ডেলিভারি সম্পন্ন করা এবং ক্রেতার ট্র্যাকিং ফল যাচাই হয়েছে। সমসাময়িক অর্ডার কনফার্ম ও অসম্পূর্ণ migration-এর দুটি জরুরি সমস্যা সংশোধন করে পুনরায় পরীক্ষা হয়েছে। বর্তমান পরিবেশে Google Fonts থেকে Anek Bangla আনতে না পেরে production build থেমেছে। Production deployment ও বাস্তব কুরিয়ার ডেলিভারি যাচাই বাকি।

## ২. প্রযুক্তি ও স্থাপত্য

| স্তর | প্রযুক্তি ও দায়িত্ব |
| --- | --- |
| Frontend | Next.js 16.4.6 App Router ও React 19। Tailwind CSS 4 দিয়ে responsive UI, Zustand দিয়ে ব্রাউজারে কার্ট, TanStack Query ও Axios দিয়ে API ডেটা এবং React Hook Form ও Zod দিয়ে ফর্ম যাচাই। |
| Backend | Node.js ও Express 5। পাবলিক স্টোর API, অ্যাডমিন API, অর্ডারের মূল্য ও ডেলিভারি চার্জ হিসাব, স্ট্যাটাস ও স্টকের নিয়ম। |
| Database | PostgreSQL ও Prisma 6। পণ্য, ভ্যারিয়েন্ট, ছবি, ক্যাটাগরি, রিভিউ, ল্যান্ডিং ব্লক, অর্ডার, অ্যাডমিন ও সাইট সেটিংসের মডেল। Schema, migration ও seed script রয়েছে। |
| ছবি ও বিশ্লেষণ | Cloudinary ছবি সংরক্ষণ ও ডেলিভারির জন্য। Meta Pixel ও server-side Conversions API দিয়ে কনফিগারযোগ্য ট্র্যাকিং। |
| ক্যাশ ও অ্যাক্সেস | Next.js cache tag দিয়ে প্রাসঙ্গিক ডেটা পুনরায় আনার ব্যবস্থা। অ্যাডমিন API-তে JWT, HTTP-only cookie ও role check। Backend-এ নির্দিষ্ট frontend origin-এর CORS, request validation এবং নির্বাচিত রুটে rate limiting রয়েছে। |

```mermaid
flowchart LR
    Shopper["ক্রেতা"] --> Web["Next.js স্টোরফ্রন্ট"]
    Admin["অ্যাডমিন"] --> Panel["Next.js অ্যাডমিন প্যানেল"]
    Web --> API["Express API"]
    Panel --> API
    API --> DB[("PostgreSQL")]
    API --> Media["Cloudinary"]
    Web --> Pixel["Meta Pixel"]
    API --> CAPI["Meta Conversions API"]
```

## ৩. ক্রেতাদের ফিচার

| অংশ | বর্তমান ফিচার |
| --- | --- |
| হোমপেজ | 1200×546 অনুপাতের Hero banner, ডেস্কটপে পাশের Hot Deals প্যানেল ও মোবাইলে নিচের প্যানেল। Hot Products ট্যাগে পণ্য না থাকলে ক্যাটালগ থেকে অফার নেওয়া হয়। ক্যাটাগরি, Quick Tabs এবং রিভিউয়ের জন্য আলাদা অংশ আছে। |
| Flash Sale | পণ্যের ডিসকাউন্ট, স্টক, বর্তমান ও পুরোনো দাম, কার্ট বাটন এবং View all। মোবাইল, ট্যাবলেট ও ডেস্কটপে যথাক্রমে ২, ৩ ও ৪টি কার্ড। অতিরিক্ত কার্ড সোয়াইপ বা অ্যারো দিয়ে দেখা যায়। `FLASH_SALE_END_AT` দিলে কাউন্টডাউন চলে। ট্যাগ দিয়ে পণ্য নির্বাচন করা হয়। |
| নেভিগেশন | মোবাইলের ওপরের বারে সরাসরি Track Order, নিচে Home, Search, Cart, Shop ও Chat। নিচের বারে হালকা কমলা কার্ভ এবং গোল Cart বাটন। ওপরের মেনুতে নতুন গ্রিড আইকন, ছয়টি শর্টকাট, ট্র্যাকিং, সাপোর্ট, About, Staff sign in ও Special Offers। |
| ক্যাটালগ ও পণ্যের পেজ | লাইভ সার্চ, ক্যাটাগরি ও সাব-ক্যাটাগরি, দাম, স্টক, অফার, ট্যাগ ও সাজানোর ফিল্টার। পণ্যে ছবি, ভ্যারিয়েন্ট, স্টক, ডিসকাউন্ট, ডেলিভারি তথ্য ও রিভিউ। নতুন রিভিউ অনুমোদনের পরে ক্রেতাদের কাছে প্রকাশের backend ব্যবস্থা আছে। |
| কার্ট, COD ও ট্র্যাকিং | কার্টে পণ্য যোগ, পরিমাণ বদল ও সরানো যায়। কার্ট ব্রাউজারে থাকে। Checkout-এ নাম, ফোন, জেলা ও ঠিকানা যাচাই হয়। অর্ডার সফল হলে নিশ্চিতকরণ পেজ ও স্থানীয় অর্ডার ইতিহাসের ব্যবস্থা আছে। ট্র্যাকিংয়ে অর্ডার নম্বর ও ফোন প্রয়োজন। |
| পণ্যের ল্যান্ডিং পেজ | `/p/[slug]`-এ সাজানো ব্লক দিয়ে পণ্যের পেজ। Hero, গ্যালারি, ভিডিও, ফিচার, FAQ, অফার, তুলনা, রিভিউ ও অর্ডার ফর্মসহ বিভিন্ন ব্লক আছে। |
| তথ্য ও SEO | About, Privacy, Terms, Return Policy ও কাস্টম পেজ, যোগাযোগের জন্য ফোন/WhatsApp/Messenger, এবং `robots.txt` ও `sitemap.xml`। |

## ৪. অ্যাডমিন ও অর্ডার পরিচালনা

- **ড্যাশবোর্ড ও রিপোর্ট।** অর্ডার, বিক্রি ও স্টকের সারাংশ। Analytics-এ সময়সীমা, স্ট্যাটাস, বিক্রির প্রবণতা ও শীর্ষ পণ্য। আয়ের হিসাবে Delivered অর্ডার ব্যবহৃত হয়। CSV ডাউনলোড করা যায় এবং প্রিন্ট ডায়ালগ থেকে PDF হিসেবে সেভ করা যায়।
- **অর্ডার।** নম্বর, ফোন বা গ্রাহকের তথ্য দিয়ে সার্চ, স্ট্যাটাস ফিল্টার, এক ক্লিকে কনফার্ম, কুরিয়ার নাম ও ট্র্যাকিং কোড যোগ, ইনভয়েস প্রিভিউ ও প্রিন্ট। API-তে স্ট্যাটাসের নিয়ম এবং Prisma transaction-এর মধ্যে স্টক সমন্বয় আছে। প্রযোজ্য বাতিল বা রিটার্নে স্টক ফেরত দেওয়ার লজিক রয়েছে।
- **পণ্য ও কনটেন্ট।** পণ্য তৈরি, সম্পাদনা, ছবি আপলোড, ভ্যারিয়েন্ট, দাম, স্টক, ল্যান্ডিং কনটেন্ট ও পণ্যের প্রদর্শনের ক্রম নিয়ন্ত্রণ। ক্যাটাগরি, ব্যানার, কাস্টম পেজ ও হোমপেজের Flash Sale, Hot Products এবং Today’s Picks পরিচালনার সুবিধা রয়েছে।
- **স্টোর সেটিংস।** নাম, লোগো, যোগাযোগ, ঢাকা ও ঢাকার বাইরের চার্জ, সাম্প্রতিক বিক্রির পপআপ এবং Meta Pixel সেটিংস পরিচালনা করা যায়। Purchase ইভেন্ট অর্ডার তৈরি বা কনফার্মের সময় পাঠানোর অপশন আছে।
- **রিভিউ মডারেশন।** Backend-এ অ্যাডমিন রিভিউ তালিকা, অনুমোদন ও ডিলিট API রয়েছে। বর্তমান অ্যাডমিন রুটে আলাদা রিভিউ মডারেশন স্ক্রিন পাওয়া যায়নি।

## ৫. যাচাইয়ের ফল

| পরীক্ষা | ফল |
| --- | --- |
| লোকাল ওয়েব রুট | হোম, ক্যাটালগ, ট্র্যাকিং, checkout, admin login, `robots.txt` ও `sitemap.xml` HTTP 200 দিয়েছে। |
| লোকাল Backend API | Health, products, category tree, banners, settings ও Flash Sale tag query HTTP 200 দিয়েছে। লগইন ছাড়া admin dashboard API HTTP 401 দিয়েছে। |
| ব্রাউজার | ৩৯০, ৭৬৮ ও ১৪৪০px-এ বর্তমান ৫টি Flash Sale পণ্যের মধ্যে যথাক্রমে ২, ৩ ও ৪টি কার্ড দৃশ্যমান ছিল। মোবাইল মেনু, কার্টে পণ্য যোগ ও ধরে রাখা, COD ফর্ম, ক্যাটালগ ও ট্র্যাকিং ফর্ম খোলা যাচাই হয়েছে। লোকাল হোমপেজে ক্যাম্পেইন টাইমার সক্রিয় ছিল না। |
| Backend syntax | ৫৫টি JavaScript ফাইল `node --check` পাস করেছে। |
| Frontend ESLint | ১১১টি ফাইলে ১৩টি error ও ১১টি warning। Errors প্রধানত React effect-এ সরাসরি state update এবং একটি refs-সংক্রান্ত নিয়মে। Warnings-এর মধ্যে image element ও hook dependencies আছে। |
| Frontend production build | `npm.cmd run build` ব্যর্থ। `next/font` এই পরিবেশে Google Fonts থেকে Anek Bangla আনতে পারেনি। |
| অর্ডার E2E | আলাদা PostgreSQL test schema ও অস্থায়ী অ্যাডমিন ব্যবহার করে ব্রাউজার এবং API উভয় পথে যাচাই হয়েছে। ফল নিচে দেওয়া আছে। |

### COD অর্ডার থেকে ডেলিভারি পর্যন্ত পরীক্ষা

পরীক্ষায় আসল storefront, admin UI, Express API ও PostgreSQL ব্যবহার হয়েছে। ব্রাউজারের API রিকোয়েস্ট আলাদা টেস্ট ব্যাকএন্ডে পাঠানো হয়েছে। টেস্ট schema-গুলো যাচাই শেষে সরানো হয়েছে। Meta, cache revalidation, বাস্তব কুরিয়ার পরিবহন, ইনভয়েস প্রিন্ট এবং CSV/PDF export এই পরীক্ষার পরিধির বাইরে ছিল।

| পরীক্ষা | ফল |
| --- | --- |
| ক্রেতার checkout | ক্যাটালগ থেকে পণ্য কার্টে নিয়ে COD ফর্ম জমা দিলে `201` ও `PENDING` অর্ডার পাওয়া গেছে। পণ্য ৳৭৫০ + ঢাকার চার্জ ৳৬০ = ৳৮১০। Success পেজে একই অর্ডার নম্বর দেখা গেছে। |
| অ্যাডমিনের workflow | অস্থায়ী অ্যাকাউন্টে লগইন, কনফার্মে স্টক ৮ থেকে ৭, তারপর `PACKAGING → SHIPPED → DELIVERED`। কুরিয়ার ও ট্র্যাকিং কোড সেভ হয়েছে। ইনভয়েস প্রিভিউ খোলা গেছে। |
| ক্রেতার ট্র্যাকিং | সঠিক ফোনে ট্র্যাকিং ফর্মে Delivered ও কুরিয়ারের কোড দেখা গেছে। ভুল ফোনে API `404` দিয়েছে। |
| দাম, ভ্যারিয়েন্ট ও রিটার্ন | একটি বৈধ mixed order-এ সাধারণ ও ভ্যারিয়েন্ট পণ্যের দাম সার্ভারে হিসাব হয়েছে। ঢাকা ও ঢাকার বাইরের চার্জ যথাক্রমে ৳৬০ ও ৳১২০ পাওয়া গেছে। বৈধ রিটার্নে সাধারণ ও ভ্যারিয়েন্টের স্টক ফিরেছে। |
| অনুমতি ও স্ট্যাটাস | লগইন ছাড়া অ্যাডমিন অর্ডার API `401` দিয়েছে। `PENDING → DELIVERED` সরাসরি পাঠালে `400` হয়েছে। পরপর দ্বিতীয়বার কনফার্ম করাও প্রত্যাখ্যাত হয়েছে। |

### পরীক্ষায় নিশ্চিত করা ঘাটতি

| অগ্রাধিকার | পর্যবেক্ষণ ও প্রভাব | সোর্স |
| --- | --- | --- |
| সমাধান হয়েছে | স্টক ৭ থাকা অবস্থায় ৫টি করে চাওয়া দুই অর্ডার একসঙ্গে কনফার্ম করলে এখন একটি সফল হয়, অন্যটি পর্যাপ্ত স্টক নেই বলে প্রত্যাখ্যাত হয় এবং স্টক ২ থাকে। একই অর্ডার একবারই স্টক কাটে বা ফেরত দেয়। স্বাভাবিক ভ্যারিয়েন্ট অর্ডারেও স্টকের সীমা পরীক্ষায় পাস করেছে। | [Order service](../asokini-backend/src/modules/order/order.service.js) |
| সমাধান হয়েছে | নতুন migration-এ `Category.imageUrl`, `Category.publicId` ও চারটি landing block type যোগ হয়েছে। খালি schema, পুরোনো migration থেকে upgrade, আংশিকভাবে আগে থেকে উপস্থিত কলাম ও enum, এবং পুনরায় migration চালানো পরীক্ষা করা হয়েছে। Migration শেষে schema diff-এ কোনো পরিবর্তন বাকি ছিল না। | [নতুন migration](../asokini-backend/prisma/migrations/20261209103000_sync_category_images_and_landing_blocks/migration.sql) |
| উচ্চ | সাধারণ স্টক ৮ থাকা অবস্থায় একই পণ্য ৫ + ৫ করে দুটি লাইনে পাঠালে API অর্ডার গ্রহণ করেছে। পরে কনফার্ম ব্যর্থ হয়েছে এবং transaction স্টক ঠিক রেখেছে। অর্ডার তৈরি করার সময় একই পণ্য ও ভ্যারিয়েন্টের মোট পরিমাণ যাচাই প্রয়োজন। | [Order creation](../asokini-backend/src/modules/order/order.service.js) |
| উচ্চ | ভ্যারিয়েন্ট থাকা পণ্য `variantId` ছাড়াও তৈরি ও কনফার্ম হয়েছে। পণ্যের মোট স্টক ৫ থেকে ৪ হলেও ভ্যারিয়েন্টের স্টক ৫-ই ছিল। ভ্যারিয়েন্ট নির্বাচন ও সেই ভ্যারিয়েন্টের স্টক সার্ভারেও বাধ্যতামূলক করা দরকার। | [Variant handling](../asokini-backend/src/modules/order/order.service.js) |
| মাঝারি | অ্যাডমিন UI-তে কুরিয়ার ও ট্র্যাকিং কোড ফিল্ড বাধ্যতামূলক। সরাসরি API-তে দুটো খালি পাঠিয়েও অর্ডার `SHIPPED` হয়েছে। স্ট্যাটাসভিত্তিক validation API-তেও দরকার। | [Status validation](../asokini-backend/src/modules/order/order.validation.js) |
| মাঝারি | `+880` ফরম্যাটের সঠিক ফোনে ট্র্যাকিং API `400` দিয়েছে। ফোন স্বাভাবিক করার controller-এর আগে validation চলে। | [Order routes](../asokini-backend/src/modules/order/order.routes.js) |
| মাঝারি | Success পেজের ট্র্যাকিং লিংক URL-এ অর্ডার নম্বর পাঠায়। লিংক ট্যাপ করার পর ট্র্যাকিং ইনপুট খালি ছিল, ফলে ক্রেতাকে নম্বর আবার লিখতে হয়। | [Success পেজ](src/app/(shop)/order-success/page.jsx), [Tracking পেজ](src/app/(shop)/track-order/page.jsx) |

## ৬. রিলিজের আগে অগ্রাধিকার

| অগ্রাধিকার | কাজ ও কারণ |
| --- | --- |
| ১. Build ও lint | ডেপ্লয়মেন্ট পরিবেশে Anek Bangla পাওয়া নিশ্চিত করে clean build চালাতে হবে। Font self-host করলে build-এর নেটওয়ার্ক নির্ভরতা কমবে। Lint errors ঠিক করে full lint পুনরায় চালাতে হবে। |
| ২. অর্ডার ও স্টক | ভ্যারিয়েন্ট নির্বাচন ও একাধিক লাইনের মোট স্টক যাচাইয়ের ঘাটতি ঠিক করে checkout পুনরায় পরীক্ষা করতে হবে। Production-এ backend-এর নতুন সংস্করণ চালুর আগে `npx prisma migrate deploy` চালাতে হবে। |
| ৩. রিপোর্টের ডেটা | Analytics বর্তমানে admin orders endpoint থেকে পাওয়া সর্বশেষ সর্বোচ্চ ১০০ অর্ডারের ওপর চলে। দীর্ঘ সময়সীমা ও বড় অর্ডার ভলিউমে নির্ভুল রিপোর্টের জন্য server-side date-range query এবং pagination বা aggregation প্রয়োজন। |
| ৪. ইন্টিগ্রেশন ও অপারেশন | Production domain/SSL, admin cookie/CORS, Cloudinary upload, Meta event deduplication, cache revalidation, database backup/restore এবং monitoring যাচাই করতে হবে। কুরিয়ার নাম ও tracking code হাতে যোগ করার ফ্লো আছে। স্বয়ংক্রিয় কুরিয়ার বুকিং ও অনলাইন পেমেন্ট গেটওয়ে বর্তমান কোডে পাওয়া যায়নি। |
| ৫. রিগ্রেশন কাভারেজ | দুই প্যাকেজের scripts-এ automated test suite চালানোর কমান্ড পাওয়া যায়নি। Checkout, স্টক, অ্যাডমিন অ্যাক্সেস ও campaign deadline-এর জন্য পুনরাবৃত্ত পরীক্ষার ব্যবস্থা অগ্রাধিকার পাবে। |

## ৭. চালানো ও কনফিগারেশন

| অংশ | প্রয়োজনীয় তথ্য |
| --- | --- |
| Frontend | `npm.cmd run dev` দিয়ে Windows-এ চালানো যায়। লোকাল ঠিকানা `http://localhost:3000`। `NEXT_PUBLIC_API_URL` দিয়ে API base এবং `NEXT_PUBLIC_SITE_URL` দিয়ে সাইটের URL নির্ধারণ করা হয়। |
| Backend | `npm.cmd run dev` বা `npm.cmd start`। লোকাল API `http://localhost:5000/api`। `DATABASE_URL`, `JWT_SECRET` ও সঠিক `FRONTEND_URL` কনফিগার করতে হয়। Prisma migration ও seed-এর আলাদা scripts রয়েছে। |
| ক্যাম্পেইন ও ইন্টিগ্রেশন | `FLASH_SALE_END_AT` ISO 8601 সময় ও timezone সহ দিন। Cloudinary ও Meta-এর জন্য সংশ্লিষ্ট configuration প্রয়োজন। Backend থেকে Next.js cache revalidation ব্যবহার করলে দুই পাশে একই `REVALIDATE_SECRET` লাগে। |

### প্রজেক্টের সোর্স

- [হোমপেজ](src/app/(shop)/page.jsx), [Flash Sale](src/components/shop/FlashSaleSection.jsx), [স্টোর মেনু](src/components/layout/StoreMenu.jsx) ও [মোবাইল বটম বার](src/components/layout/MobileBottomNav.jsx)
- [Checkout ফর্ম](src/components/shop/CheckoutForm.jsx), [অর্ডার রিপোর্ট](src/components/admin/ReportsAnalytics.jsx) ও [আগের অগ্রগতি রিপোর্ট](WEBSITE_PROGRESS_REPORT_BN.md)
- [Backend API](../asokini-backend/src/app.js), [অর্ডার সার্ভিস](../asokini-backend/src/modules/order/order.service.js) ও [Prisma schema](../asokini-backend/prisma/schema.prisma)
