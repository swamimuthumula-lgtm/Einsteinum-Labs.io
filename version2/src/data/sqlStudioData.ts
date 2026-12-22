export type PracticeDbId = 'retail' | 'hr';

export type PracticeDbDefinition = {
  id: PracticeDbId;
  name: string;
  shortName: string;
  description: string;
  defaultQuery: string;
  seedSql: string;
};

export type SqlChallenge = {
  id: string;
  difficulty: 'Basics' | 'Intermediate' | 'Advanced';
  database: PracticeDbId;
  title: string;
  objective: string;
  hint: string;
  sql: string;
};

export const PRACTICE_DATABASES: Record<PracticeDbId, PracticeDbDefinition> = {
  retail: {
    id: 'retail',
    name: 'Retail Analytics',
    shortName: 'retail_analytics',
    description: 'Customers, orders, line items, products, and payments.',
    defaultQuery: `SELECT c.full_name, c.city, COUNT(o.order_id) AS orders, ROUND(SUM(o.total_amount), 2) AS revenue
FROM customers c
JOIN orders o ON c.customer_id = o.customer_id
WHERE c.status = 'active'
GROUP BY c.customer_id, c.full_name, c.city
ORDER BY revenue DESC;`,
    seedSql: `
CREATE TABLE customers (
  customer_id VARCHAR PRIMARY KEY,
  full_name VARCHAR NOT NULL,
  city VARCHAR NOT NULL,
  segment VARCHAR NOT NULL,
  status VARCHAR NOT NULL,
  signup_date DATE NOT NULL
);

CREATE TABLE products (
  product_id VARCHAR PRIMARY KEY,
  product_name VARCHAR NOT NULL,
  category VARCHAR NOT NULL,
  unit_price DECIMAL NOT NULL,
  in_stock INTEGER NOT NULL
);

CREATE TABLE orders (
  order_id VARCHAR PRIMARY KEY,
  customer_id VARCHAR NOT NULL,
  order_date DATE NOT NULL,
  status VARCHAR NOT NULL,
  total_amount DECIMAL NOT NULL,
  FOREIGN KEY (customer_id) REFERENCES customers(customer_id)
);

CREATE TABLE order_items (
  order_item_id INTEGER PRIMARY KEY,
  order_id VARCHAR NOT NULL,
  product_id VARCHAR NOT NULL,
  quantity INTEGER NOT NULL,
  unit_price DECIMAL NOT NULL,
  FOREIGN KEY (order_id) REFERENCES orders(order_id),
  FOREIGN KEY (product_id) REFERENCES products(product_id)
);

CREATE TABLE payments (
  payment_id VARCHAR PRIMARY KEY,
  order_id VARCHAR NOT NULL,
  payment_method VARCHAR NOT NULL,
  amount DECIMAL NOT NULL,
  paid_on DATE NOT NULL,
  payment_status VARCHAR NOT NULL,
  FOREIGN KEY (order_id) REFERENCES orders(order_id)
);

INSERT INTO customers VALUES
  ('C001', 'Anika Rao', 'Bengaluru', 'Enterprise', 'active', '2025-01-14'),
  ('C002', 'Daniel Chen', 'Singapore', 'SMB', 'active', '2025-02-09'),
  ('C003', 'Maya Singh', 'Mumbai', 'Consumer', 'inactive', '2024-11-22'),
  ('C004', 'Liam Carter', 'London', 'Enterprise', 'active', '2025-03-04'),
  ('C005', 'Sofia Patel', 'Hyderabad', 'SMB', 'active', '2025-04-19'),
  ('C006', 'Noah Kim', 'Seoul', 'Consumer', 'active', '2025-05-02'),
  ('C007', 'Elena Brooks', 'Toronto', 'Enterprise', 'active', '2025-05-27'),
  ('C008', 'Arjun Mehta', 'Pune', 'SMB', 'inactive', '2024-09-12'),
  ('C009', 'Hana Sato', 'Tokyo', 'Consumer', 'active', '2025-06-11'),
  ('C010', 'Omar Hassan', 'Dubai', 'Enterprise', 'active', '2025-07-03');

INSERT INTO products VALUES
  ('P101', 'Analytics Workspace Pro', 'Software', 249.00, 999),
  ('P102', 'Modern SQL Handbook', 'Book', 39.50, 140),
  ('P103', 'Snowflake Architecture Kit', 'Course', 499.00, 999),
  ('P104', 'Cloud Cost Monitor', 'Software', 149.00, 999),
  ('P105', 'Data Modeling Flashcards', 'Book', 29.00, 85),
  ('P106', 'dbt Pipelines Bootcamp', 'Course', 379.00, 999),
  ('P107', 'Executive KPI Templates', 'Templates', 79.00, 999),
  ('P108', 'Python EDA Starter Pack', 'Course', 199.00, 999);

INSERT INTO orders VALUES
  ('O1001', 'C001', '2026-01-12', 'completed', 499.00),
  ('O1002', 'C002', '2026-01-15', 'completed', 118.50),
  ('O1003', 'C001', '2026-02-02', 'completed', 398.00),
  ('O1004', 'C004', '2026-02-08', 'completed', 748.00),
  ('O1005', 'C005', '2026-02-14', 'completed', 249.00),
  ('O1006', 'C006', '2026-02-19', 'completed', 68.50),
  ('O1007', 'C007', '2026-03-01', 'completed', 878.00),
  ('O1008', 'C009', '2026-03-05', 'completed', 199.00),
  ('O1009', 'C010', '2026-03-09', 'pending', 578.00),
  ('O1010', 'C004', '2026-03-14', 'completed', 379.00),
  ('O1011', 'C003', '2025-12-18', 'refunded', 249.00),
  ('O1012', 'C002', '2026-03-21', 'completed', 149.00),
  ('O1013', 'C007', '2026-04-02', 'completed', 249.00),
  ('O1014', 'C010', '2026-04-07', 'completed', 499.00);

INSERT INTO order_items VALUES
  (1, 'O1001', 'P103', 1, 499.00),
  (2, 'O1002', 'P102', 3, 39.50),
  (3, 'O1003', 'P101', 1, 249.00),
  (4, 'O1003', 'P104', 1, 149.00),
  (5, 'O1004', 'P103', 1, 499.00),
  (6, 'O1004', 'P101', 1, 249.00),
  (7, 'O1005', 'P101', 1, 249.00),
  (8, 'O1006', 'P102', 1, 39.50),
  (9, 'O1006', 'P105', 1, 29.00),
  (10, 'O1007', 'P103', 1, 499.00),
  (11, 'O1007', 'P106', 1, 379.00),
  (12, 'O1008', 'P108', 1, 199.00),
  (13, 'O1009', 'P103', 1, 499.00),
  (14, 'O1009', 'P107', 1, 79.00),
  (15, 'O1010', 'P106', 1, 379.00),
  (16, 'O1011', 'P101', 1, 249.00),
  (17, 'O1012', 'P104', 1, 149.00),
  (18, 'O1013', 'P101', 1, 249.00),
  (19, 'O1014', 'P103', 1, 499.00);

INSERT INTO payments VALUES
  ('PAY-01', 'O1001', 'Card', 499.00, '2026-01-12', 'settled'),
  ('PAY-02', 'O1002', 'UPI', 118.50, '2026-01-15', 'settled'),
  ('PAY-03', 'O1003', 'Card', 398.00, '2026-02-02', 'settled'),
  ('PAY-04', 'O1004', 'Wire', 748.00, '2026-02-08', 'settled'),
  ('PAY-05', 'O1005', 'UPI', 249.00, '2026-02-14', 'settled'),
  ('PAY-06', 'O1006', 'Card', 68.50, '2026-02-19', 'settled'),
  ('PAY-07', 'O1007', 'Wire', 878.00, '2026-03-01', 'settled'),
  ('PAY-08', 'O1008', 'Card', 199.00, '2026-03-05', 'settled'),
  ('PAY-09', 'O1010', 'Wire', 379.00, '2026-03-14', 'settled'),
  ('PAY-10', 'O1011', 'Card', 249.00, '2025-12-18', 'refunded'),
  ('PAY-11', 'O1012', 'UPI', 149.00, '2026-03-21', 'settled'),
  ('PAY-12', 'O1013', 'Card', 249.00, '2026-04-02', 'settled'),
  ('PAY-13', 'O1014', 'Wire', 499.00, '2026-04-07', 'settled');
`,
  },
  hr: {
    id: 'hr',
    name: 'People Operations',
    shortName: 'people_ops',
    description: 'Employees, departments, salaries, reviews, and attendance.',
    defaultQuery: `SELECT e.employee_id, e.full_name, d.department_name, e.salary, e.hired_on
FROM employees e
JOIN departments d ON e.department_id = d.department_id
ORDER BY e.salary DESC;`,
    seedSql: `
CREATE TABLE departments (
  department_id VARCHAR PRIMARY KEY,
  department_name VARCHAR NOT NULL,
  location VARCHAR NOT NULL,
  budget DECIMAL NOT NULL
);

CREATE TABLE employees (
  employee_id INTEGER PRIMARY KEY,
  full_name VARCHAR NOT NULL,
  department_id VARCHAR NOT NULL,
  job_title VARCHAR NOT NULL,
  salary DECIMAL NOT NULL,
  hired_on DATE NOT NULL,
  FOREIGN KEY (department_id) REFERENCES departments(department_id)
);

CREATE TABLE salaries (
  salary_id INTEGER PRIMARY KEY,
  employee_id INTEGER NOT NULL,
  amount DECIMAL NOT NULL,
  effective_from DATE NOT NULL,
  reason VARCHAR NOT NULL,
  FOREIGN KEY (employee_id) REFERENCES employees(employee_id)
);

CREATE TABLE reviews (
  review_id INTEGER PRIMARY KEY,
  employee_id INTEGER NOT NULL,
  review_year INTEGER NOT NULL,
  rating DECIMAL NOT NULL,
  promotion_ready INTEGER NOT NULL,
  FOREIGN KEY (employee_id) REFERENCES employees(employee_id)
);

CREATE TABLE attendance (
  record_id INTEGER PRIMARY KEY,
  employee_id INTEGER NOT NULL,
  month VARCHAR NOT NULL,
  days_present INTEGER NOT NULL,
  days_remote INTEGER NOT NULL,
  FOREIGN KEY (employee_id) REFERENCES employees(employee_id)
);

INSERT INTO departments VALUES
  ('D10', 'Data Platform', 'Bengaluru', 850000.00),
  ('D20', 'Analytics & BI', 'London', 540000.00),
  ('D30', 'AI Engineering', 'Singapore', 720000.00),
  ('D40', 'Operations', 'Toronto', 360000.00);

INSERT INTO employees VALUES
  (1, 'Asha Nair', 'D10', 'Staff Data Engineer', 112000.00, '2022-01-10'),
  (2, 'Ben Carter', 'D10', 'Senior Data Engineer', 94000.00, '2023-05-15'),
  (3, 'Chitra Rao', 'D20', 'Lead BI Analyst', 88000.00, '2021-09-01'),
  (4, 'Diego Morales', 'D20', 'Product Analyst', 68000.00, '2024-03-04'),
  (5, 'Emma Lin', 'D30', 'ML Engineer', 105000.00, '2023-08-07'),
  (6, 'Farah Khan', 'D40', 'People Ops Specialist', 59000.00, '2025-02-12'),
  (7, 'Gaurav Joshi', 'D10', 'Analytics Engineer', 82000.00, '2024-01-20'),
  (8, 'Hannah Kim', 'D30', 'Applied AI Scientist', 118000.00, '2022-11-14'),
  (9, 'Ivan Petrov', 'D20', 'Data Analyst', 68000.00, '2024-07-08'),
  (10, 'Maya Patel', 'D30', 'MLOps Engineer', 96000.00, '2023-10-23');

INSERT INTO salaries VALUES
  (1, 1, 98000.00, '2024-01-01', 'Annual review'),
  (2, 1, 112000.00, '2026-01-01', 'Promotion'),
  (3, 2, 86000.00, '2024-06-01', 'Annual review'),
  (4, 2, 94000.00, '2026-01-01', 'Merit increase'),
  (5, 3, 88000.00, '2025-01-01', 'Annual review'),
  (6, 4, 68000.00, '2024-03-04', 'Hire'),
  (7, 5, 95000.00, '2024-08-01', 'Annual review'),
  (8, 5, 105000.00, '2026-01-01', 'Merit increase'),
  (9, 6, 59000.00, '2025-02-12', 'Hire'),
  (10, 7, 82000.00, '2025-02-01', 'Annual review'),
  (11, 8, 118000.00, '2025-06-01', 'Retention'),
  (12, 9, 68000.00, '2024-07-08', 'Hire'),
  (13, 10, 96000.00, '2025-10-01', 'Annual review');

INSERT INTO reviews VALUES
  (1, 1, 2025, 4.9, 1),
  (2, 2, 2025, 4.4, 1),
  (3, 3, 2025, 4.6, 0),
  (4, 4, 2025, 3.8, 0),
  (5, 5, 2025, 4.7, 1),
  (6, 6, 2025, 4.1, 0),
  (7, 7, 2025, 4.2, 0),
  (8, 8, 2025, 4.8, 1),
  (9, 9, 2025, 3.9, 0),
  (10, 10, 2025, 4.5, 1);

INSERT INTO attendance VALUES
  (1, 1, '2026-03', 12, 10),
  (2, 2, '2026-03', 15, 7),
  (3, 3, '2026-03', 10, 12),
  (4, 4, '2026-03', 16, 6),
  (5, 5, '2026-03', 8, 14),
  (6, 6, '2026-03', 18, 4),
  (7, 7, '2026-03', 13, 9),
  (8, 8, '2026-03', 9, 13),
  (9, 9, '2026-03', 14, 8),
  (10, 10, '2026-03', 11, 11);
`,
  },
};

export const SQL_CHALLENGES: SqlChallenge[] = [
  {
    id: 'active-customers',
    difficulty: 'Basics',
    database: 'retail',
    title: 'Filter active customers',
    objective: 'Return active customer names, cities, and segments sorted by signup date.',
    hint: "Filter with WHERE status = 'active' and sort using ORDER BY signup_date.",
    sql: `SELECT customer_id, full_name, city, segment, signup_date
FROM customers
WHERE status = 'active'
ORDER BY signup_date ASC;`,
  },
  {
    id: 'product-catalog',
    difficulty: 'Basics',
    database: 'retail',
    title: 'Top priced products',
    objective: 'List the 5 highest-priced products along with category and stock.',
    hint: 'Sort by unit_price DESC and limit the result to 5 rows.',
    sql: `SELECT product_id, product_name, category, unit_price, in_stock
FROM products
ORDER BY unit_price DESC
LIMIT 5;`,
  },
  {
    id: 'customer-revenue',
    difficulty: 'Intermediate',
    database: 'retail',
    title: 'Order revenue by customer',
    objective: 'Join customers and orders to compute completed order count and revenue.',
    hint: "Join on customer_id, filter status = 'completed', and aggregate with SUM().",
    sql: `SELECT c.full_name, c.segment, COUNT(o.order_id) AS completed_orders, ROUND(SUM(o.total_amount), 2) AS total_revenue
FROM customers c
JOIN orders o ON c.customer_id = o.customer_id
WHERE o.status = 'completed'
GROUP BY c.customer_id, c.full_name, c.segment
ORDER BY total_revenue DESC;`,
  },
  {
    id: 'category-sales',
    difficulty: 'Intermediate',
    database: 'retail',
    title: 'Revenue by product category',
    objective: 'Aggregate line-item revenue and units sold for every product category.',
    hint: 'Join order_items with products and multiply quantity * unit_price.',
    sql: `SELECT p.category,
       SUM(oi.quantity) AS units_sold,
       ROUND(SUM(oi.quantity * oi.unit_price), 2) AS gross_revenue
FROM order_items oi
JOIN products p ON oi.product_id = p.product_id
GROUP BY p.category
ORDER BY gross_revenue DESC;`,
  },
  {
    id: 'rank-salaries',
    difficulty: 'Advanced',
    database: 'hr',
    title: 'Rank salaries by department',
    objective: 'Use DENSE_RANK() to rank employees by salary inside each department.',
    hint: 'PARTITION BY department_id and ORDER BY salary DESC inside OVER().',
    sql: `SELECT e.employee_id,
       e.full_name,
       d.department_name,
       e.salary,
       DENSE_RANK() OVER (
         PARTITION BY e.department_id
         ORDER BY e.salary DESC
       ) AS dept_salary_rank
FROM employees e
JOIN departments d ON e.department_id = d.department_id
ORDER BY d.department_name, dept_salary_rank;`,
  },
  {
    id: 'promo-cte',
    difficulty: 'Advanced',
    database: 'hr',
    title: 'High-performer salary gap',
    objective: 'Use a CTE to compare each employee salary against their department average.',
    hint: 'Compute AVG(salary) per department in a CTE, then join back to employees.',
    sql: `WITH dept_avg AS (
  SELECT department_id, ROUND(AVG(salary), 2) AS avg_salary
  FROM employees
  GROUP BY department_id
)
SELECT e.full_name,
       d.department_name,
       e.salary,
       a.avg_salary,
       ROUND(e.salary - a.avg_salary, 2) AS diff_from_avg,
       r.rating
FROM employees e
JOIN departments d ON e.department_id = d.department_id
JOIN dept_avg a ON e.department_id = a.department_id
JOIN reviews r ON e.employee_id = r.employee_id
ORDER BY diff_from_avg DESC;`,
  },
];

export type SqlGuideCategory =
  | 'Aggregates'
  | 'Filtering'
  | 'Joins & Grouping'
  | 'Window Functions'
  | 'CTEs & Strings';

export type SqlGuideItem = {
  id: string;
  category: SqlGuideCategory;
  name: string;
  syntax: string;
  description: string;
  database: PracticeDbId;
  exampleSql: string;
};

export const SQL_GUIDE_ITEMS: SqlGuideItem[] = [
  {
    id: 'count',
    category: 'Aggregates',
    name: 'COUNT()',
    syntax: 'COUNT(*) / COUNT(column)',
    description: 'Counts total rows or non-NULL values in a column.',
    database: 'retail',
    exampleSql: `SELECT status, COUNT(*) AS order_count\nFROM orders\nGROUP BY status\nORDER BY order_count DESC;`,
  },
  {
    id: 'count-distinct',
    category: 'Aggregates',
    name: 'COUNT(DISTINCT)',
    syntax: 'COUNT(DISTINCT column)',
    description: 'Counts unique non-NULL values, ignoring duplicates.',
    database: 'retail',
    exampleSql: `SELECT COUNT(DISTINCT city) AS unique_cities,\n       COUNT(DISTINCT customer_id) AS ordering_customers\nFROM orders\nJOIN customers USING (customer_id);`,
  },
  {
    id: 'distinct',
    category: 'Filtering',
    name: 'DISTINCT',
    syntax: 'SELECT DISTINCT column',
    description: 'Removes duplicate rows from your query output.',
    database: 'retail',
    exampleSql: `SELECT DISTINCT category\nFROM products\nORDER BY category;`,
  },
  {
    id: 'min-max',
    category: 'Aggregates',
    name: 'MIN() / MAX()',
    syntax: 'MIN(column), MAX(column)',
    description: 'Finds the lowest and highest values in a column.',
    database: 'hr',
    exampleSql: `SELECT department_id,\n       MIN(salary) AS min_salary,\n       MAX(salary) AS max_salary\nFROM employees\nGROUP BY department_id;`,
  },
  {
    id: 'sum-avg',
    category: 'Aggregates',
    name: 'SUM() / AVG()',
    syntax: 'SUM(column), ROUND(AVG(column), 2)',
    description: 'Calculates total and average numeric values.',
    database: 'retail',
    exampleSql: `SELECT status,\n       COUNT(*) AS orders,\n       ROUND(SUM(total_amount), 2) AS total_amount,\n       ROUND(AVG(total_amount), 2) AS avg_order\nFROM orders\nGROUP BY status;`,
  },
  {
    id: 'case-when',
    category: 'Filtering',
    name: 'CASE WHEN',
    syntax: 'CASE WHEN cond THEN val ELSE other END',
    description: 'Creates conditional columns like an IF / ELSE expression.',
    database: 'hr',
    exampleSql: `SELECT full_name,\n       salary,\n       CASE\n         WHEN salary >= 100000 THEN 'Senior Band'\n         WHEN salary >= 80000 THEN 'Mid Band'\n         ELSE 'Associate Band'\n       END AS salary_band\nFROM employees\nORDER BY salary DESC;`,
  },
  {
    id: 'between-in',
    category: 'Filtering',
    name: 'BETWEEN & IN',
    syntax: 'WHERE col BETWEEN a AND b / col IN (x, y)',
    description: 'Filters a range of values or matches any item in a list.',
    database: 'retail',
    exampleSql: `SELECT product_name, category, unit_price\nFROM products\nWHERE category IN ('Course', 'Software')\n  AND unit_price BETWEEN 140 AND 400\nORDER BY unit_price DESC;`,
  },
  {
    id: 'like',
    category: 'Filtering',
    name: 'LIKE',
    syntax: "WHERE column LIKE '%pattern%'",
    description: 'Matches text patterns using % (any chars) and _ (one char).',
    database: 'retail',
    exampleSql: `SELECT product_name, category, unit_price\nFROM products\nWHERE product_name LIKE '%SQL%'\n   OR product_name LIKE '%Data%';`,
  },
  {
    id: 'coalesce',
    category: 'Filtering',
    name: 'COALESCE()',
    syntax: 'COALESCE(col, fallback)',
    description: 'Returns the first non-NULL value in the argument list.',
    database: 'retail',
    exampleSql: `SELECT o.order_id,\n       o.status,\n       COALESCE(p.payment_method, 'Unpaid') AS payment_method\nFROM orders o\nLEFT JOIN payments p ON o.order_id = p.order_id\nORDER BY o.order_date;`,
  },
  {
    id: 'having',
    category: 'Joins & Grouping',
    name: 'GROUP BY & HAVING',
    syntax: 'GROUP BY col HAVING COUNT(*) > 1',
    description: 'Filters aggregated groups after GROUP BY has run.',
    database: 'retail',
    exampleSql: `SELECT c.full_name,\n       COUNT(o.order_id) AS order_count,\n       ROUND(SUM(o.total_amount), 2) AS total_spend\nFROM customers c\nJOIN orders o ON c.customer_id = o.customer_id\nGROUP BY c.customer_id, c.full_name\nHAVING COUNT(o.order_id) >= 2\nORDER BY total_spend DESC;`,
  },
  {
    id: 'left-join',
    category: 'Joins & Grouping',
    name: 'LEFT JOIN',
    syntax: 'FROM a LEFT JOIN b ON a.id = b.a_id',
    description: 'Keeps all rows from the left table and matches from the right.',
    database: 'retail',
    exampleSql: `SELECT c.full_name,\n       c.status,\n       COUNT(o.order_id) AS orders\nFROM customers c\nLEFT JOIN orders o ON c.customer_id = o.customer_id\nGROUP BY c.customer_id, c.full_name, c.status\nORDER BY orders ASC;`,
  },
  {
    id: 'row-number',
    category: 'Window Functions',
    name: 'ROW_NUMBER()',
    syntax: 'ROW_NUMBER() OVER (PARTITION BY ... ORDER BY ...)',
    description: 'Assigns a unique sequential number within each partition.',
    database: 'hr',
    exampleSql: `SELECT full_name, department_id, salary,\n       ROW_NUMBER() OVER (\n         PARTITION BY department_id\n         ORDER BY salary DESC\n       ) AS row_num\nFROM employees\nORDER BY department_id, row_num;`,
  },
  {
    id: 'rank-dense',
    category: 'Window Functions',
    name: 'RANK() / DENSE_RANK()',
    syntax: 'DENSE_RANK() OVER (PARTITION BY col ORDER BY col DESC)',
    description: 'Ranks rows with ties; DENSE_RANK leaves no gaps after ties.',
    database: 'hr',
    exampleSql: `SELECT full_name, department_id, salary,\n       RANK() OVER (PARTITION BY department_id ORDER BY salary DESC) AS rnk,\n       DENSE_RANK() OVER (PARTITION BY department_id ORDER BY salary DESC) AS dense_rnk\nFROM employees\nORDER BY department_id, dense_rnk;`,
  },
  {
    id: 'lag-lead',
    category: 'Window Functions',
    name: 'LAG() / LEAD()',
    syntax: 'LAG(col, 1) OVER (ORDER BY date)',
    description: 'Looks at the previous or next row without a self-join.',
    database: 'retail',
    exampleSql: `SELECT order_id, order_date, total_amount,\n       LAG(total_amount) OVER (ORDER BY order_date) AS prev_order_amount\nFROM orders\nORDER BY order_date;`,
  },
  {
    id: 'running-total',
    category: 'Window Functions',
    name: 'Running SUM() OVER',
    syntax: 'SUM(col) OVER (ORDER BY date)',
    description: 'Computes a cumulative running total across ordered rows.',
    database: 'retail',
    exampleSql: `SELECT order_date,\n       total_amount,\n       ROUND(SUM(total_amount) OVER (ORDER BY order_date, order_id), 2) AS running_revenue\nFROM orders\nWHERE status = 'completed'\nORDER BY order_date, order_id;`,
  },
  {
    id: 'cte',
    category: 'CTEs & Strings',
    name: 'WITH (CTE)',
    syntax: 'WITH cte_name AS (SELECT ...) SELECT * FROM cte_name',
    description: 'Breaks complex multi-step SQL into clean, readable blocks.',
    database: 'hr',
    exampleSql: `WITH dept_summary AS (\n  SELECT department_id,\n         COUNT(*) AS headcount,\n         ROUND(AVG(salary), 2) AS avg_salary\n  FROM employees\n  GROUP BY department_id\n)\nSELECT d.department_name, s.headcount, s.avg_salary\nFROM dept_summary s\nJOIN departments d ON s.department_id = d.department_id\nORDER BY s.avg_salary DESC;`,
  },
  {
    id: 'strings',
    category: 'CTEs & Strings',
    name: 'UPPER() / LOWER() / SUBSTR()',
    syntax: 'UPPER(col), SUBSTR(col, 1, 7)',
    description: 'Formats text casing and extracts substrings (great for dates).',
    database: 'retail',
    exampleSql: `SELECT full_name,\n       UPPER(city) AS city_upper,\n       SUBSTR(signup_date, 1, 7) AS signup_month\nFROM customers\nORDER BY signup_month, full_name;`,
  },
  {
    id: 'nullif',
    category: 'Filtering',
    name: 'NULLIF()',
    syntax: 'NULLIF(expr1, expr2)',
    description: 'Returns NULL when two values match—prevents divide-by-zero errors.',
    database: 'retail',
    exampleSql: `SELECT order_id,\n       total_amount,\n       ROUND(total_amount / NULLIF(discount_amount, 0), 2) AS amount_to_discount\nFROM orders\nORDER BY order_id;`,
  },
  {
    id: 'exists',
    category: 'Joins & Grouping',
    name: 'EXISTS / NOT EXISTS',
    syntax: 'WHERE EXISTS (SELECT 1 FROM ... WHERE ...)',
    description: 'Checks whether a correlated subquery returns at least one row.',
    database: 'retail',
    exampleSql: `SELECT c.customer_id, c.full_name, c.city\nFROM customers c\nWHERE EXISTS (\n  SELECT 1\n  FROM orders o\n  WHERE o.customer_id = c.customer_id\n    AND o.status = 'completed'\n)\nORDER BY c.full_name;`,
  },
  {
    id: 'group-concat',
    category: 'Aggregates',
    name: 'GROUP_CONCAT()',
    syntax: "GROUP_CONCAT(col, ', ')",
    description: 'Combines grouped row values into a single comma-separated string.',
    database: 'retail',
    exampleSql: `SELECT c.full_name,\n       COUNT(o.order_id) AS orders,\n       GROUP_CONCAT(o.status, ', ') AS order_statuses\nFROM customers c\nJOIN orders o ON c.customer_id = o.customer_id\nGROUP BY c.customer_id, c.full_name\nORDER BY orders DESC;`,
  },
  {
    id: 'replace-length',
    category: 'CTEs & Strings',
    name: 'REPLACE() / LENGTH()',
    syntax: "REPLACE(col, 'old', 'new'), LENGTH(col)",
    description: 'Substitutes substrings and measures character length of text.',
    database: 'hr',
    exampleSql: `SELECT full_name,\n       LENGTH(full_name) AS name_length,\n       REPLACE(role, 'Engineer', 'Eng.') AS short_role\nFROM employees\nORDER BY name_length DESC;`,
  },
  {
    id: 'cast',
    category: 'CTEs & Strings',
    name: 'CAST()',
    syntax: 'CAST(expr AS REAL / INTEGER / TEXT)',
    description: 'Explicitly converts values between numeric, integer, and text types.',
    database: 'retail',
    exampleSql: `SELECT order_id,\n       total_amount,\n       CAST(total_amount AS INTEGER) AS rounded_down_int,\n       CAST(order_id AS TEXT) || '-' || status AS order_tag\nFROM orders\nORDER BY order_id;`,
  },
  {
    id: 'strftime',
    category: 'CTEs & Strings',
    name: 'STRFTIME()',
    syntax: "STRFTIME('%Y-%m', date_col)",
    description: 'Extracts formatted year, month, or day parts from ISO date strings.',
    database: 'retail',
    exampleSql: `SELECT STRFTIME('%Y-%m', order_date) AS order_month,\n       COUNT(*) AS order_count,\n       ROUND(SUM(total_amount), 2) AS monthly_revenue\nFROM orders\nGROUP BY order_month\nORDER BY order_month;`,
  },
  {
    id: 'ntile',
    category: 'Window Functions',
    name: 'NTILE()',
    syntax: 'NTILE(4) OVER (ORDER BY col DESC)',
    description: 'Buckets ordered rows into N roughly equal quartiles or tiers.',
    database: 'hr',
    exampleSql: `SELECT full_name,\n       salary,\n       NTILE(3) OVER (ORDER BY salary DESC) AS compensation_tier\nFROM employees\nORDER BY salary DESC;`,
  },
  {
    id: 'first-value',
    category: 'Window Functions',
    name: 'FIRST_VALUE()',
    syntax: 'FIRST_VALUE(col) OVER (PARTITION BY ... ORDER BY ...)',
    description: 'Returns the top value from the current window frame for comparison.',
    database: 'hr',
    exampleSql: `SELECT full_name,\n       department_id,\n       salary,\n       FIRST_VALUE(full_name) OVER (\n         PARTITION BY department_id\n         ORDER BY salary DESC\n       ) AS top_earner_in_dept\nFROM employees\nORDER BY department_id, salary DESC;`,
  },
];
