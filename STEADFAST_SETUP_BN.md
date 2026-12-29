# Steadfast বুকিং চালু করা

## আগে থেকেই Steadfast চালু থাকলে এই আপডেটটি দিন

১. ব্যাকএন্ড ও ডেটাবেসের ব্যাকআপ রাখুন। asokini-backend/steadfast-status-cpanel.zip ব্যাকএন্ডের মূল ফোল্ডারে এক্সট্র্যাক্ট করুন। আগের API কী অপরিবর্তিত থাকবে।

২. নতুন তিনটি কলাম courierStatus, courierCheckedAt ও courierNextCheckAt যোগ করতে Prisma migration ব্যবহার করলে `npx prisma migrate status` দেখে `npx prisma migrate deploy` চালান। আগে phpMyAdmin দিয়ে কলাম যোগ করে থাকলে নতুন তিনটি কলাম অনুপস্থিত আছে কি না মিলিয়ে শুধু prisma/migrations/20261229030000_courier_status/migration.sql একবার চালান। একই migration দুই পদ্ধতিতে চালাবেন না।

৩. cPanel Node.js অ্যাপের পরিবেশে `npm run prisma:cpanel` চালান। স্ক্রিপ্ট না থাকলে `node scripts/prisma-cpanel.cjs` চালান। Startup file src/server.js রেখে Restart করুন। ফ্রন্টএন্ড ডিপ্লয় করুন।

৪. Admin → Order management → Shipped-এ CN ও Status দেখুন। অর্ডার খুললে শেষ সফল যাচাইয়ের সময় দেখাবে। সার্ভার চলাকালে প্রতি ১০ সেকেন্ডে সর্বোচ্চ ৫টি বকেয়া অর্ডার পরীক্ষা করে। সফল যাচাইয়ের পর অন্তত এক মিনিট অপেক্ষা করে। খোলা পেজ প্রতি ৩০ সেকেন্ডে রিফ্রেশ হয়। সার্ভার ঘুমিয়ে থাকলে সিঙ্ক থামবে। সেক্ষেত্রে cPanel Cron Jobs-এ ব্যাকএন্ডের একই Node environment ও working directory থেকে প্রতি মিনিটে `node scripts/sync-steadfast.cjs` চালাতে পারেন।

৫. কেবল Shipped Steadfast অর্ডার যেগুলোতে CN বা ট্র্যাকিং কোড আছে সেগুলো সিঙ্ক হয়। CN না থাকলে ড্যাশ দেখায়। Pending থাকলে সর্বশেষ টাইমলাইনে রাইডার নিয়োগের তথ্যও যাচাই হয়। চূড়ান্ত Delivered এলে Delivered ট্যাবে যায়। বাতিল ও আংশিক ডেলিভারির কুরিয়ার স্ট্যাটাস দেখালেও স্থানীয় স্টক ও অর্ডার স্ট্যাটাস অপরিবর্তিত থাকে। ব্যর্থ হলে আগের স্ট্যাটাস রেখে তিন মিনিট পর পুনরায় চেষ্টা করে।

## প্রথমবার সার্ভার সেটআপ

ফ্রন্টএন্ডের অর্ডার পেজ বর্তমানে https://api.asokini.com/api ব্যবহার করে। লোকাল ব্যাকএন্ডের পরিবর্তন সেই সার্ভারে ডিপ্লয় না হওয়া পর্যন্ত নতুন সুবিধা চালু হবে না।

১. বর্তমান ব্যাকএন্ড ও MySQL ডেটাবেসের ব্যাকআপ নিন। asokini-backend ফোল্ডারের steadfast-cpanel.zip একটি আপডেট প্যাকেজ। বর্তমান কোডের সঙ্গে মিলিয়ে ব্যাকএন্ডের মূল ফোল্ডারে ফাইল বসান। এতে .env বা node_modules নেই। Node.js 18 বা নতুন সংস্করণ প্রয়োজন।

২. Prisma migration দিয়ে পরিচালিত সার্ভারে ব্যাকএন্ডের মূল ফোল্ডারে চালান।

```sh
npx prisma migrate status
npx prisma migrate deploy
npx prisma generate
```

প্রথম কমান্ডে অন্য অপ্রয়োগ করা migration থাকলে সেগুলোও deploy হবে। আগে তালিকা মিলিয়ে নিন। migration history না থাকা পুরোনো cPanel ডেটাবেসে সরাসরি deploy করবেন না। phpMyAdmin-এ order টেবিলে courierBooking ও courierConsignmentId দুটি কলামই অনুপস্থিত থাকলে prisma/migrations/20261229020000_steadfast/migration.sql একবার চালান। আগের সিরিয়াল নম্বর আপডেটের order_sequence টেবিল না থাকলে 20261229010000_order_sequence/migration.sql একবার চালান। এরপর npx prisma generate চালান। একই পরিবর্তন SQL ও migrate deploy দুইভাবে চালাবেন না।

৩. Steadfast মার্চেন্ট অ্যাকাউন্টের API credentials থেকে cPanel → Setup Node.js App → backend → Environment Variables-এ এই দুইটি মান বসান। ফ্রন্টএন্ড, GitHub বা চ্যাটে আসল কী দেবেন না।

```dotenv
STEADFAST_API_KEY=
STEADFAST_SECRET_KEY=
```

৪. ব্যাকএন্ড রিস্টার্ট করুন। ফ্রন্টএন্ড ডিপ্লয় করে Admin → Order management → Steadfast → Test connection চাপুন। এটি শুধু সংযোগ পরীক্ষা করে। অ্যাকাউন্টের ব্যালেন্স ব্রাউজারে ফেরত পাঠানো হয় না।

## প্রতিদিনের ব্যবহার

- অর্ডার Confirm করলে আগের নিয়মে স্টক কমবে। Confirmed বা Packaging থেকে ক্রেতা, ঠিকানা ও COD মিলিয়ে Book Steadfast চাপুন। এক ক্লিকেই আসল বুকিং হবে।
- COD অর্ডারের সম্পূর্ণ মোট টাকা, ডেলিভারি চার্জ ও ছাড়সহ। অগ্রিম পেমেন্ট নেওয়া থাকলে এই বাটন ব্যবহার করবেন না। Steadfast প্যানেলে সঠিক বকেয়া দিয়ে বুক করে Packaging → Manual shipping দিয়ে তথ্য রাখুন।
- ইনভয়েস হিসেবে অর্ডার নম্বর যায়। একই মার্চেন্ট অ্যাকাউন্টের অন্য দোকানে একই ইনভয়েস নম্বর থাকলে আগে মিলিয়ে নিন।
- সফল হলে স্থানীয় স্ট্যাটাস Shipped হয়, ট্র্যাকিং কোড ও consignment ID সেভ হয়। এটি কুরিয়ার পিকআপ বা ডেলিভারি নিশ্চিত করে না। গ্রাহক অর্ডার ট্র্যাকিং পেজে কোড পাবেন।
- উত্তর না এলে পেজ রিফ্রেশ করে Steadfast প্যানেলে ইনভয়েস, ফোন ও টাকা মিলিয়ে দেখুন। পাঠানোর সময় সংযোগ বিচ্ছিন্ন হলে এক মিনিট পরে রিফ্রেশ করুন। বুকিং থাকলে Link booking দিয়ে ট্র্যাকিং কোড বসান। বুকিং হয়নি নিশ্চিত হলেই Unlock চাপুন। Unlock নিজে থেকে পার্সেল পাঠায় না।
- সাইটে Cancel বা Return করলে Steadfast-এ পার্সেল বাতিল হয় না। কুরিয়ারের প্যানেলে আগে আলাদাভাবে ব্যবস্থা নিন। বাতিল বা আংশিক ডেলিভারিতে স্টক নিজে থেকে বাড়ে না।

## কোড

- ফ্রন্টএন্ডে src/app/admin/orders/page.jsx এবং src/services/admin.service.js
- ব্যাকএন্ডে src/modules/order/steadfast.service.js, order.routes.js, order.controller.js, order.service.js, src/config/env.js ও prisma/schema.prisma
- ব্যাকএন্ডে লোকাল টেস্ট চালাতে `node --test scripts/steadfast.test.js scripts/admin-order.test.js`। টেস্টে কুরিয়ারের নকল রেসপন্স ও মেমরিতে রাখা অর্ডার ব্যবহার করা হয়।
