# অ্যাডমিন থেকে অর্ডার তৈরি

## ব্যবহার

**Admin → Order management → Create order** খুলুন। অর্ডারের উৎস, নাম, মোবাইল, পূর্ণ ঠিকানা ও ডেলিভারি এলাকা দিন। **Add product** থেকে পণ্য খুঁজে ভ্যারিয়েন্ট ও পরিমাণ বাছুন। প্রয়োজন হলে ছাড়, ফ্রি ডেলিভারি ও অ্যাডমিন নোটে ক্যাম্পেইনের নাম দিন। মোট টাকা মিলিয়ে **Create order** চাপুন।

নতুন অর্ডার **Pending** তালিকায় আসবে। কাস্টমারকে অর্ডার নম্বরটি দিতে পারবেন। **Confirm** করলে স্টক কমবে। পরের ধাপগুলোতে একই ইনভয়েস ও কুরিয়ার সুবিধা ব্যবহার করুন। **All sources** থেকে আলাদা চ্যানেলের অর্ডার খুঁজুন।

মেসেজ থেকে তথ্য হাতে এন্ট্রি করতে হবে। এই অর্ডারগুলো ওয়েবসাইটের Meta Purchase, CAPI রিপোর্ট বা পাবলিক বিক্রির পপআপে যাবে না। পুরোনো অর্ডারগুলো Website হিসেবে থাকবে।

## cPanel আপডেট

১. বর্তমান ব্যাকএন্ড ও MySQL ডেটাবেস ব্যাকআপ নিন। `admin-order-cpanel.zip` ফাইলটি আগের অর্ডার এডিট ও ডিসকাউন্ট আপডেটসহ চলমান asokini-backend-এর জন্য। এটি সম্পূর্ণ সার্ভার নয়। প্রথমে আলাদা ফোল্ডারে খুলে লাইভ ফাইলের সঙ্গে মিলিয়ে নিন। লাইভে আলাদা পরিবর্তন থাকলে সেগুলো সংরক্ষণ করে আপডেট মেলান।

২. আগে ডেটাবেসে `orderSource` কলাম যোগ করুন। নিচের যেকোনো একটি পদ্ধতি ব্যবহার করুন।

- **Prisma migration চালু থাকলে** ব্যাকএন্ড রুটে ZIP-এর `prisma/schema.prisma` এবং নতুন migration ফোল্ডারটি যোগ করুন। Node.js environment চালু করে `npx prisma migrate status` দেখুন। শুধু `20261222010000_admin_order_source` বাকি থাকলে `npx prisma migrate deploy` চালান। আরও migration বাকি থাকলে আগে সেগুলো যাচাই করুন।
- **phpMyAdmin দিয়ে আগের আপডেটগুলো করে থাকলে** সঠিক ডেটাবেসের `order` টেবিলে `discount` আছে এবং `orderSource` নেই নিশ্চিত করুন। ZIP-এর `prisma/migrations/20261222010000_admin_order_source/migration.sql` একবার চালান। এরপর একই migration আবার চালাবেন না। আপডেটেড স্কিমা ও migration ফোল্ডার ব্যাকএন্ডে রাখুন।

৩. Node.js অ্যাপের environment-এ ব্যাকএন্ড রুট থেকে `npm run prisma:generate` চালান। cPanel-এর **Run JS Script** অপশন থাকলে সেখান থেকেও `prisma:generate` চালানো যায়। সফল হলে ZIP-এর `src/modules/order` ফাইলগুলো আপডেট করে Node.js অ্যাপ Restart করুন। নতুন কলাম ও Prisma Client প্রস্তুত হওয়ার আগে নতুন API চালু করলে ওয়েবসাইটের অর্ডারও ব্যর্থ হতে পারে।

৪. ফ্রন্টএন্ডের পরিবর্তন ডিপ্লয় করুন। স্টেজিংয়ে একটি অর্ডার তৈরি করে Pending তালিকা, সোর্স ফিল্টার, ইনভয়েস এবং Confirm করার পর স্টক যাচাই করুন।

## API

অ্যাডমিন সেশন দিয়ে `POST /api/admin/orders`। উদাহরণের পণ্য ও ভ্যারিয়েন্ট ID আসল ক্যাটালগ থেকে নিতে হবে। ভ্যারিয়েন্ট না থাকলে `variantId` হবে `null`।

```json
{
  "orderSource": "MESSENGER",
  "customer": {
    "name": "Sample Buyer",
    "phone": "01700000000",
    "address": "Example address",
    "district": "ঢাকার বাইরে"
  },
  "items": [{ "productId": "cup", "variantId": "blue", "quantity": 2 }],
  "discount": 40,
  "freeDelivery": false,
  "adminNote": "Campaign A",
  "expectedTotal": 1930
}
```

সার্ভার বর্তমান দাম, স্টক, ছাড় ও ডেলিভারি যাচাই করে। সফল হলে HTTP 201 এবং `data.orderNumber` পাওয়া যায়। মোট টাকা না মিললে HTTP 409 আসবে। নতুন দাম দেখে আবার সেভ করুন। নেটওয়ার্ক বিচ্ছিন্ন হলে আবার এন্ট্রির আগে মোবাইল দিয়ে অর্ডার খুঁজে দেখুন।

উৎসের মান `MESSENGER`, `WHATSAPP`, `INSTAGRAM`, `PHONE` বা `OTHER`। এলাকা `ঢাকা` বা `ঢাকার বাইরে`। অর্ডার খুঁজতে `GET /api/admin/orders?source=MESSENGER&status=PENDING&includeCounts=1`। ওয়েবসাইটের অর্ডার দেখতে `source=WEBSITE` ব্যবহার করুন।
