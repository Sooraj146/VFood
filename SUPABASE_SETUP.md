# Supabase Beginner Setup Guide for VFood

This guide walks you through setting up a free database on **Supabase** from scratch and provides the exact code to build and configure your online tables.

---

## Step 1: Create a Supabase Account and Project
1. Open [https://supabase.com/](https://supabase.com/) in your browser.
2. Click **Start your project** or **Sign Up** and log in (signing up with your GitHub account is easiest, or use email).
3. Once logged in, click the green **New Project** button.
4. Fill in the project details:
   - **Organization:** Select your default personal organization.
   - **Name:** Enter `VFood` (or any name you like).
   - **Database Password:** Click "Generate a password" and **copy it down somewhere safe** (you won't need it daily, but it's important).
   - **Region:** Choose a region close to you (e.g., *Mumbai / ap-south-1* or *Singapore*).
   - **Pricing Plan:** Select the **Free Tier**.
5. Click **Create new project**. 
   - *Note: It will take 1–2 minutes for Supabase to provision your new database. You will see a spinner on the dashboard.*

---

## Step 2: Get your Project API Credentials
Once your project has finished building:
1. Click the **Project Settings** (the cogwheel icon ⚙️) at the bottom of the left sidebar.
2. Click on **API** in the settings list.
3. Locate the **Project API keys** section:
   - Find the **Project URL** (under "Project API URL"). It looks like: `https://xyzabc.supabase.co`. Copy this.
   - Find the **anon / public** key (under "Project API Keys"). It is a long string of letters and numbers. Copy this.
4. **Send both the Project URL and the Anon Key to me in the chat**, and I will configure the connection!

---

## Step 3: Run the Database Setup Script
Instead of creating tables manually by clicking, Supabase has an **SQL Editor** where you can paste a script to build everything in 1 click.

1. Click on **SQL Editor** (the terminal `SQL` icon) on the left sidebar of the Supabase Dashboard.
2. Click **New Query** (or the **+** button) to open a blank text area.
3. **Copy the SQL block below** and paste it completely into that blank editor:

```sql
-- 1. Create customers table
CREATE TABLE IF NOT EXISTS customers (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    phone TEXT DEFAULT 'N/A',
    "createdAt" DATE DEFAULT CURRENT_DATE
);

-- 2. Create items presets table
CREATE TABLE IF NOT EXISTS items (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    "defaultPrice" NUMERIC NOT NULL
);

-- 3. Create sales (deliveries) table
CREATE TABLE IF NOT EXISTS sales (
    id TEXT PRIMARY KEY,
    "customerId" TEXT REFERENCES customers(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    "timeSlot" TEXT NOT NULL,
    "itemName" TEXT NOT NULL,
    quantity NUMERIC NOT NULL,
    "unitPrice" NUMERIC NOT NULL,
    "discountAmount" NUMERIC DEFAULT 0.00,
    "discountReason" TEXT DEFAULT '',
    "netTotal" NUMERIC NOT NULL
);

-- 4. Create payments table
CREATE TABLE IF NOT EXISTS payments (
    id TEXT PRIMARY KEY,
    "customerId" TEXT REFERENCES customers(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    "timeSlot" TEXT NOT NULL,
    amount NUMERIC NOT NULL
);

-- 5. Create settlements table
CREATE TABLE IF NOT EXISTS settlements (
    id TEXT PRIMARY KEY,
    date DATE NOT NULL,
    amount NUMERIC NOT NULL
);

-- 6. Seed standard food items (presets catalog)
INSERT INTO items (id, name, "defaultPrice") VALUES
('item_1', 'Fresh Milk (1L)', 60.00),
('item_2', 'Whole Wheat Bread (400g)', 45.00),
('item_3', 'Brown Eggs (Dozen)', 90.00),
('item_4', 'Basmati Rice (1kg)', 110.00),
('item_5', 'Fresh Chicken Breast (1kg)', 280.00),
('item_6', 'Organic Apples (1kg)', 180.00),
('item_7', 'Potatoes (1kg)', 30.00),
('item_8', 'Cheddar Cheese (250g)', 150.00)
ON CONFLICT (id) DO NOTHING;
```

4. Click the green **Run** button at the bottom-right of the SQL editor box.
   - You should see a success message: `"Success. No rows returned."`
   - All your tables are now created and pre-loaded with standard food items!

---

## Step 4: Disable RLS (Row Level Security) for Simple Client Access
By default, Supabase secures your database so only logged-in users can write data. For a private distributor dashboard where you are the only user running the app locally, we can disable RLS for direct access:

1. Click on **Table Editor** (the grid icon 📊) on the left sidebar of the Supabase dashboard.
2. Select the `customers` table.
3. At the top of the screen, you will see a badge that says **RLS enabled**. Click on the **RLS** dropdown next to it and select **Disable RLS** (confirm in the popup).
4. **Repeat this step** to disable RLS on the other 4 tables: `items`, `sales`, `payments`, and `settlements`.
5. Now, our React app can save daily log changes directly using the Anon key!
