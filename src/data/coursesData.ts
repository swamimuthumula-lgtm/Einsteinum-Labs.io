import type { Course } from '../types';

export const COURSES_DATA: Course[] = [
  {
    id: 'course-da',
    slug: 'data-analyst',
    title: 'Data Analyst Career Track',
    tagline: 'Master SQL, Power BI, Python & Tableau to drive mission-critical business decisions with high-impact visualizations.',
    badge: 'Analytics Track',
    duration: '12 Weeks (120+ Hourkljhgfdsas)',
    level: 'Beginner to Intermediate',
    colorScheme: {
      primary: 'var(--track-da-primary)',
      secondary: 'var(--track-da-text)',
      gradient: 'linear-gradient(135deg, var(--track-da-primary) 0%, var(--track-da-text) 100%)',
      border: 'var(--track-da-border)',
      bgGlow: 'var(--track-da-soft)',
      chipBg: 'var(--track-da-soft)',
      chipText: 'var(--track-da-text)',
    },
    tools: ['Advanced SQL', 'Power BI', 'Tableau', 'Python (Pandas/NumPy)', 'Advanced Excel & DAX', 'Statistical Analysis'],
    overview: 'Transform raw enterprise records into actionable executive narratives. This comprehensive curriculum takes you from relational data querying to building enterprise-grade executive KPI dashboards and financial forecasting models.',
    careerRoles: ['Business Intelligence Analyst', 'Product Data Analyst', 'Financial Analytics Consultant', 'Marketing Analytics Specialist'],
    prerequisites: 'No prior programming required. Basic familiarity with spreadsheets is helpful.',
    modules: [
      {
        id: 'da-m1',
        moduleNumber: 1,
        title: 'Enterprise SQL & Relational Database Architecture',
        duration: '2 Weeks • 20 Hours',
        topicsCount: 5,
        description: 'Deep dive into relational modeling, schema normalization, complex multi-table joins, subqueries, and window analytical functions.',
        projectHeadline: 'Multi-Tenant SaaS Subscription Churn & Retention Analysis in PostgreSQL',
        topics: [
          {
            id: 'da-t1-1',
            title: 'Relational Foundations, Normalization & DDL/DML',
            duration: '4 Hours',
            summary: 'Entity-relationship diagrams (ERDs), 1NF/2NF/3NF normalization, primary/foreign keys, and data integrity constraints.',
            keyTakeaways: ['Design robust relational schemas', 'Execute efficient DDL table migrations', 'Implement cascade constraints and audit trails'],
            handsOnLab: 'Design and populate an E-commerce relational schema with 12 interconnected tables.'
          },
          {
            id: 'da-t1-2',
            title: 'Advanced Querying: Multi-Table Joins & Correlated Subqueries',
            duration: '4 Hours',
            summary: 'Inner, Left, Right, Full Outer, Cross, and Self joins. Correlated subqueries and EXISTS vs IN performance comparisons.',
            keyTakeaways: ['Avoid cartesian products and duplicate rows', 'Handle multi-condition joins on historical records', 'Optimize correlated inner subqueries'],
            handsOnLab: 'Extract monthly customer lifetime values (LTV) across tiered subscription transactions.'
          },
          {
            id: 'da-t1-3',
            title: 'Window Functions & Analytical SQL Calculations',
            duration: '4 Hours',
            summary: 'ROW_NUMBER(), RANK(), DENSE_RANK(), NTILE(), LAG(), LEAD(), and running aggregations over rolling date partitions.',
            keyTakeaways: ['Compute month-over-month growth metrics without self-joins', 'Build cumulative transaction tallies and cohort ranks', 'Partition complex financial timelines'],
            handsOnLab: 'Write analytical SQL queries to detect unusual spend spikes and calculate 30-day moving averages.'
          },
          {
            id: 'da-t1-4',
            title: 'Common Table Expressions (CTEs) & Recursive Hierarchies',
            duration: '4 Hours',
            summary: 'Modularize multi-stage pipelines with CTEs, recursive CTE queries for organizational charts and multi-level product categories.',
            keyTakeaways: ['Structure clean, readable, team-maintainable SQL', 'Query recursive hierarchical data structures', 'Optimize CTE materialization vs inline views'],
            handsOnLab: 'Map a 5-level company reporting structure and calculate rollup sales metrics per division.'
          },
          {
            id: 'da-t1-5',
            title: 'Query Performance Tuning, Indexing & EXPLAIN Plans',
            duration: '4 Hours',
            summary: 'B-Tree indexes, composite indexes, query cost profiling, index scans vs sequential scans, and eliminating table locks.',
            keyTakeaways: ['Read and diagnose EXPLAIN ANALYZE execution trees', 'Select ideal composite index ordering', 'Accelerate query runtimes by 10x'],
            handsOnLab: 'Diagnose and optimize a sluggish 45-second query on a 15-million-row dataset down to 180ms.'
          }
        ]
      },
      {
        id: 'da-m2',
        moduleNumber: 2,
        title: 'Business Intelligence & Executive Dashboarding with Power BI',
        duration: '2.5 Weeks • 25 Hours',
        topicsCount: 4,
        description: 'End-to-end Power BI mastery: Power Query ETL, Star Schema data modeling, DAX measure engineering, and interactive storytelling.',
        projectHeadline: 'Executive C-Suite Sales Performance & Territory Profitability Cockpit',
        topics: [
          {
            id: 'da-t2-1',
            title: 'Power Query ETL Transformations & M-Code Automation',
            duration: '6 Hours',
            summary: 'Ingest heterogeneous data from web, CSV, SQL Server, and cloud APIs. Unpivoting, merging, appending, and parameterizing queries.',
            keyTakeaways: ['Automate repetitive data ingestion cleanups', 'Implement incremental refresh parameters', 'Standardize messy dates and currency strings'],
            handsOnLab: 'Cleanse and merge 24 messy regional store export files into a unified analytical star schema.'
          },
          {
            id: 'da-t2-2',
            title: 'Star Schema Dimensional Modeling & Relationship Semantics',
            duration: '6 Hours',
            summary: 'Fact tables vs dimension tables, 1-to-many vs many-to-many relationships, active vs inactive role-playing dimensions.',
            keyTakeaways: ['Avoid bi-directional cross-filtering pitfalls', 'Design performant dimensional models', 'Manage date tables and fiscal calendars'],
            handsOnLab: 'Construct an optimized retail sales Star Schema with FactSales, DimCustomer, DimProduct, and DimCalendar.'
          },
          {
            id: 'da-t2-3',
            title: 'DAX Deep Dive: CALCULATE, Time Intelligence & Iterators',
            duration: '7 Hours',
            summary: 'Row context vs filter context, context transition, CALCULATE modifier functions (ALL, ALLEXCEPT, KEEPFILTERS), YTD/QTD metrics.',
            keyTakeaways: ['Master the mechanics of filter context modification', 'Calculate YoY variance, moving averages, and dynamic rankings', 'Use SUMX and AVERAGEX iterators efficiently'],
            handsOnLab: 'Author 25 high-performance DAX measures for gross margin %, same-store sales growth, and budget variance.'
          },
          {
            id: 'da-t2-4',
            title: 'Visual Storytelling, Bookmarks & Power BI Service Deployment',
            duration: '6 Hours',
            summary: 'UX design principles for analytics, drill-through paths, dynamic bookmarks, conditional formatting, and workspace access roles.',
            keyTakeaways: ['Design intuitive C-suite dashboard layouts', 'Implement row-level security (RLS) for departmental privacy', 'Configure automated scheduled gateway refreshes'],
            handsOnLab: 'Deploy an interactive multi-page executive cockpit to Power BI Service with dynamic theme switching.'
          }
        ]
      },
      {
        id: 'da-m3',
        moduleNumber: 3,
        title: 'Data Storytelling & Visual Analytics with Tableau',
        duration: '2 Weeks • 20 Hours',
        topicsCount: 4,
        description: 'Craft persuasive data visualizations, Level of Detail (LOD) calculations, parameters, actions, and spatial geospatial mapping.',
        projectHeadline: 'Global Supply Chain Logistics & Fleet Bottleneck Heatmap',
        topics: [
          {
            id: 'da-t3-1',
            title: 'Visual Analytics Foundations & Chart Archetypes',
            duration: '5 Hours',
            summary: 'Choosing the right chart: dual-axis combos, bullet graphs, box plots, scatter plots, waterfall charts, and Pareto analysis.',
            keyTakeaways: ['Identify cognitive load traps in visual design', 'Create dual-axis synchronized KPI trackers', 'Construct 80/20 Pareto distribution curves'],
            handsOnLab: 'Build a hospital patient triage & emergency wait-time diagnostic dashboard.'
          },
          {
            id: 'da-t3-2',
            title: 'Level of Detail (LOD) Calculations: FIXED, INCLUDE, EXCLUDE',
            duration: '5 Hours',
            summary: 'Bypass worksheet aggregation granularity with FIXED, INCLUDE, and EXCLUDE expressions for advanced cohort analysis.',
            keyTakeaways: ['Calculate customer first purchase date cohorts', 'Compute market share % against national benchmarks', 'Determine multi-level nested averages'],
            handsOnLab: 'Build a cohort retention matrix comparing retention curves across marketing acquisition channels.'
          },
          {
            id: 'da-t3-3',
            title: 'Interactive Parameters, Sets & Dynamic Actions',
            duration: '5 Hours',
            summary: 'Parameter actions, set actions, what-if sensitivity analysis, and URL link-outs for drill-down exploration.',
            keyTakeaways: ['Empower end-users with dynamic metric selectors', 'Design seamless drill-down overlays', 'Build dynamic top-N filters with parameter sliders'],
            handsOnLab: 'Develop an interactive pricing elasticity simulator for a hotel reservation platform.'
          },
          {
            id: 'da-t3-4',
            title: 'Geospatial Analytics & Publishing to Tableau Cloud',
            duration: '5 Hours',
            summary: 'Custom spatial polygons, choropleth maps, density heatmaps, and secure enterprise publication.',
            keyTakeaways: ['Map custom delivery zones using GeoJSON', 'Publish workbooks with governed data sources', 'Set up automated data extract schedules'],
            handsOnLab: 'Visualize national delivery fleet route delays and fuel expenditure hotspots.'
          }
        ]
      },
      {
        id: 'da-m4',
        moduleNumber: 4,
        title: 'Python for Exploratory Data Analysis & Automation',
        duration: '2.5 Weeks • 25 Hours',
        topicsCount: 4,
        description: 'Leverage Python, Pandas, NumPy, and Seaborn to clean messy datasets, detect outliers, and automate report generation pipelines.',
        projectHeadline: 'Automated Fintech Credit Risk & Transaction Fraud EDA Engine',
        topics: [
          {
            id: 'da-t4-1',
            title: 'Python Core & NumPy Numerical Computing',
            duration: '6 Hours',
            summary: 'List comprehensions, dictionary mappings, lambda functions, NumPy ndarrays, vectorization, and mathematical broadcasting.',
            keyTakeaways: ['Write idiomatic, clean Python scripts', 'Harness vectorization for 50x faster math over loops', 'Manage environments with venv and pip'],
            handsOnLab: 'Simulate 10,000 Monte Carlo portfolio investment returns using NumPy array operations.'
          },
          {
            id: 'da-t4-2',
            title: 'Pandas Data Wrangling, Cleaning & Merging Mastery',
            duration: '7 Hours',
            summary: 'DataFrames, Series, Boolean masking, loc/iloc indexing, handling missing values, text parsing, and outer merges.',
            keyTakeaways: ['Handle dirty and null values systematically', 'Perform multi-key outer joins across disparate datasets', 'Apply vectorized string functions for cleanup'],
            handsOnLab: 'Clean a messy 500,000-row CRM customer export with inconsistent phone formats and missing addresses.'
          },
          {
            id: 'da-t4-3',
            title: 'Grouping, Aggregations & Pivot Tables in Python',
            duration: '6 Hours',
            summary: 'groupby() pipelines, agg() with custom metrics, pivot_table(), melt(), and time-series resampling.',
            keyTakeaways: ['Aggregate multi-index financial metrics', 'Resample tick-level timestamp data into weekly metrics', 'Reshape data between wide and long format effortlessly'],
            handsOnLab: 'Compute 12-month trailing revenue, churn rates, and ARPU across customer segments.'
          },
          {
            id: 'da-t4-4',
            title: 'Statistical Visualization with Seaborn & Matplotlib',
            duration: '6 Hours',
            summary: 'Distribution plots, KDEs, pairplots, correlation heatmaps, violin plots, and publication-ready export themes.',
            keyTakeaways: ['Discover hidden multi-variable correlations', 'Detect outliers and skewed distributions', 'Export high-res vector figures for executive slide decks'],
            handsOnLab: 'Produce an end-to-end statistical EDA report with automated PDF export on fintech loan default factors.'
          }
        ]
      },
      {
        id: 'da-m5',
        moduleNumber: 5,
        title: 'Business Statistics, Hypothesis Testing & A/B Experimentation',
        duration: '1.5 Weeks • 15 Hours',
        topicsCount: 3,
        description: 'Understand the mathematical rigor behind business experiments: p-values, confidence intervals, sample sizing, and regression.',
        projectHeadline: 'E-commerce Checkout Funnel A/B Conversion Experimentation Suite',
        topics: [
          {
            id: 'da-t5-1',
            title: 'Descriptive Statistics & Probability Distributions',
            duration: '5 Hours',
            summary: 'Mean, median, IQR, variance, standard deviation, Normal/Gaussian distribution, Central Limit Theorem, and Z-scores.',
            keyTakeaways: ['Differentiate between normal and power-law distributions', 'Calculate reliable confidence bounds on small samples', 'Identify statistical data contamination'],
            handsOnLab: 'Standardize customer spending patterns and detect extreme outlier accounts.'
          },
          {
            id: 'da-t5-2',
            title: 'Hypothesis Testing & A/B Experiment Design',
            duration: '5 Hours',
            summary: 'Null vs Alternative hypothesis, Type I & Type II errors, p-values, t-tests, Chi-square tests for categorical independence, power calculations.',
            keyTakeaways: ['Calculate statistical sample size requirements prior to test rollout', 'Evaluate whether conversion lifts are statistically significant', 'Avoid p-hacking and multiple testing traps'],
            handsOnLab: 'Analyze a live website redesign A/B test with 85,000 visitor sessions to declare a winning variant.'
          },
          {
            id: 'da-t5-3',
            title: 'Linear & Logistic Regression for Business Insights',
            duration: '5 Hours',
            summary: 'Ordinary Least Squares (OLS), R-squared, coefficient interpretation, multi-collinearity (VIF), and odds ratios in logistic regression.',
            keyTakeaways: ['Quantify the direct dollar impact of key marketing levers', 'Interpret regression coefficients accurately for leadership', 'Predict customer churn probability'],
            handsOnLab: 'Model real estate pricing determinants using multi-variable linear regression in Python.'
          }
        ]
      },
      {
        id: 'da-m6',
        moduleNumber: 6,
        title: 'Capstone Portfolio Projects & Mock Technical Interviews',
        duration: '1.5 Weeks • 15 Hours',
        topicsCount: 2,
        description: 'Synthesize everything into two complete, production-grade portfolio projects reviewed by senior industry directors.',
        projectHeadline: 'Full-Cycle Enterprise Analytics Delivery: From Raw DB to Live Dashboard',
        topics: [
          {
            id: 'da-t6-1',
            title: 'Comprehensive Industry Capstone Project Execution',
            duration: '8 Hours',
            summary: 'Ingest raw transactional data, model in SQL, analyze with Python, build a C-level Power BI dashboard, and document findings.',
            keyTakeaways: ['Produce a GitHub-ready analytics portfolio repository', 'Present business recommendations in an executive memo', 'Receive 1:1 code review and design critique'],
            handsOnLab: 'Deliver the enterprise B2B SaaS revenue retention and customer health dashboard.'
          },
          {
            id: 'da-t6-2',
            title: 'Live SQL Assessment & Business Case Interview Prep',
            duration: '7 Hours',
            summary: 'Timed live SQL whiteboard tests, metrics breakdown questions (e.g., "Why did daily active users drop 4%?"), and resume polishing.',
            keyTakeaways: ['Conquer timed SQL coding rounds', 'Master root-cause analysis communication frameworks', 'Optimize resume and portfolio for recruiter visibility'],
            handsOnLab: 'Complete 3 timed live SQL interview simulations with instant automated scoring.'
          }
        ]
      }
    ]
  },
  {
    id: 'course-ds',
    slug: 'data-scientist',
    title: 'Data Scientist & AI Engineer Immersive',
    tagline: 'Engineer end-to-end Machine Learning, Deep Learning, and Generative AI systems from mathematical foundations to cloud production.',
    badge: 'Data Science Track',
    duration: '16 Weeks (180+ Hours)',
    level: 'Intermediate to Advanced',
    colorScheme: {
      primary: 'var(--track-ds-primary)',
      secondary: 'var(--track-ds-text)',
      gradient: 'linear-gradient(135deg, var(--track-ds-primary) 0%, var(--track-ds-text) 100%)',
      border: 'var(--track-ds-border)',
      bgGlow: 'var(--track-ds-soft)',
      chipBg: 'var(--track-ds-soft)',
      chipText: 'var(--track-ds-text)',
    },
    tools: ['Python 3.12', 'Scikit-learn', 'PyTorch', 'TensorFlow', 'Hugging Face Transformers', 'MLflow & Docker', 'LangChain & Vector DBs'],
    overview: 'Go beyond basic model fitting. Master algorithmic math, supervised/unsupervised machine learning, deep learning vision and sequence models, modern LLM agents with RAG, and production MLOps deployment pipelines.',
    careerRoles: ['Machine Learning Engineer', 'Senior Data Scientist', 'AI Research Engineer', 'Applied AI Scientist'],
    prerequisites: 'Basic Python programming knowledge and undergraduate-level math fundamentals.',
    modules: [
      {
        id: 'ds-m1',
        moduleNumber: 1,
        title: 'Mathematical Foundations for Machine Learning',
        duration: '2.5 Weeks • 25 Hours',
        topicsCount: 4,
        description: 'Master the linear algebra, multivariate calculus, optimization, and probability theory required to understand algorithm internals.',
        projectHeadline: 'Custom Gradient Descent & Matrix Factorization Engine Built from Scratch',
        topics: [
          {
            id: 'ds-t1-1',
            title: 'Linear Algebra: Vector Spaces, Eigenvalues & SVD',
            duration: '6 Hours',
            summary: 'Dot products, projection matrices, determinant properties, eigenvalues/eigenvectors, Singular Value Decomposition (SVD), and matrix rank.',
            keyTakeaways: ['Understand dimensionality reduction mathematically', 'Implement image compression using SVD', 'Deconstruct covariance matrices'],
            handsOnLab: 'Implement Principal Component Analysis (PCA) from pure NumPy matrix operations.'
          },
          {
            id: 'ds-t1-2',
            title: 'Multivariate Calculus & Convex Optimization',
            duration: '6 Hours',
            summary: 'Partial derivatives, Jacobians, Hessians, directional gradients, convex cost surfaces, and learning rate scheduling.',
            keyTakeaways: ['Derive loss gradients analytically', 'Understand saddle points, local minima, and vanishing gradients', 'Implement adaptive optimizers (Adam, RMSProp)'],
            handsOnLab: 'Code stochastic gradient descent (SGD) and Adam optimizer with momentum from scratch.'
          },
          {
            id: 'ds-t1-3',
            title: 'Probability Theory, Bayesian Inference & Information Theory',
            duration: '7 Hours',
            summary: 'Joint/marginal probability, Bayes theorem, Maximum Likelihood Estimation (MLE), Maximum A Posteriori (MAP), entropy, and KL-divergence.',
            keyTakeaways: ['Derive cross-entropy loss from first principles', 'Apply Bayesian inference to quantify model uncertainty', 'Formulate MLE estimates for probability distributions'],
            handsOnLab: 'Build a Bayesian spam classifier with Laplace smoothing.'
          },
          {
            id: 'ds-t1-4',
            title: 'Feature Engineering & Preprocessing Pipelines',
            duration: '6 Hours',
            summary: 'Handling high-cardinality categorical variables, Target Encoding, Power transforms (Box-Cox, Yeo-Johnson), scaling, and Scikit-learn Pipeline objects.',
            keyTakeaways: ['Prevent data leakage between train/val/test splits', 'Build reusable transformation transformers with BaseEstimator', 'Automate feature selection techniques (mutual info, recursive feature elimination)'],
            handsOnLab: 'Develop a leak-free preprocessing pipeline handling 80 mixed clinical trial variables.'
          }
        ]
      },
      {
        id: 'ds-m2',
        moduleNumber: 2,
        title: 'Supervised Learning & Ensemble Algorithms',
        duration: '3 Weeks • 35 Hours',
        topicsCount: 5,
        description: 'Comprehensive coverage of regression, classification, decision trees, Random Forests, Gradient Boosted Machines (XGBoost, LightGBM, CatBoost).',
        projectHeadline: 'High-Frequency Financial Default Prediction with Tuned XGBoost & Optuna',
        topics: [
          {
            id: 'ds-t2-1',
            title: 'Linear, Ridge, Lasso & ElasticNet Regularization',
            duration: '7 Hours',
            summary: 'Bias-variance tradeoff, L1 vs L2 penalty geometries, sparse weight vectors, and cross-validation hyperparameter grids.',
            keyTakeaways: ['Control overfitting with geometric regularization', 'Select sparse features via Lasso shrinkage', 'Tune alpha/lambda penalties via K-Fold CV'],
            handsOnLab: 'Fit Regularized ElasticNet regression on genomic microarray data with 50,000 features.'
          },
          {
            id: 'ds-t2-2',
            title: 'Tree-Based Architectures: ID3, C4.5, CART & Pruning',
            duration: '7 Hours',
            summary: 'Gini impurity vs Shannon entropy, split finding algorithms, post-pruning, cost-complexity pruning (ccp_alpha), and decision boundaries.',
            keyTakeaways: ['Understand exact split decision criteria', 'Prevent tree memorization with cost-complexity pruning', 'Extract interpretable rule sets from tree depths'],
            handsOnLab: 'Construct a pure Python DecisionTree classifier class without external ML libraries.'
          },
          {
            id: 'ds-t2-3',
            title: 'Random Forests & Bagging Ensembles',
            duration: '7 Hours',
            summary: 'Bootstrap aggregation, out-of-bag (OOB) error estimation, random feature subsampling, and feature importance calculations (MDI vs MDA).',
            keyTakeaways: ['Reduce variance without increasing bias', 'Use OOB scoring to speed up validation loops', 'Identify permutation feature importances reliably'],
            handsOnLab: 'Train a 500-tree Random Forest to predict customer lifetime retention.'
          },
          {
            id: 'ds-t2-4',
            title: 'Gradient Boosting: XGBoost, LightGBM & CatBoost',
            duration: '7 Hours',
            summary: 'Residual fitting, second-order Taylor expansion loss, histogram-based split finding, handling categorical variables natively, and GPU acceleration.',
            keyTakeaways: ['Master state-of-the-art competitive ML algorithms', 'Tune learning rates, subsample ratios, and regularization terms', 'Handle large-scale datasets with LightGBM histograms'],
            handsOnLab: 'Benchmark XGBoost vs LightGBM on 2 million records with Bayesian hyperparameter tuning (Optuna).'
          },
          {
            id: 'ds-t2-5',
            title: 'Model Evaluation Metrics & Imbalanced Classification',
            duration: '7 Hours',
            summary: 'ROC-AUC, Precision-Recall curves, F1/F-beta scores, Matthews Correlation Coefficient, cost-sensitive learning, SMOTE, and calibration curves.',
            keyTakeaways: ['Choose appropriate metrics for heavily skewed classes (0.1% positive rate)', 'Calibrate model probabilities via Platt scaling and Isotonic regression', 'Define business dollar loss matrices'],
            handsOnLab: 'Engineer a fraud detection model optimizing net profit after false alarm investigation costs.'
          }
        ]
      },
      {
        id: 'ds-m3',
        moduleNumber: 3,
        title: 'Deep Learning with PyTorch & Computer Vision',
        duration: '3.5 Weeks • 40 Hours',
        topicsCount: 4,
        description: 'Transition from classical ML to neural architectures: Tensors, autograd, Multi-Layer Perceptrons, Convolutional Networks (CNNs), and Transfer Learning.',
        projectHeadline: 'Automated Medical Diagnostic Image Segmentation & Classification Pipeline',
        topics: [
          {
            id: 'ds-t3-1',
            title: 'PyTorch Tensors, Autograd & Building Custom Modules',
            duration: '10 Hours',
            summary: 'Dynamic computation graphs, GPU tensor allocation, loss functions, custom torch.nn.Module layers, and Dataset/DataLoader workflows.',
            keyTakeaways: ['Write idiomatic PyTorch training loops with validation passes', 'Inspect gradient flows and backpropagation backward passes', 'Handle multi-threaded batch loading with pinned memory'],
            handsOnLab: 'Build and train a 4-layer fully connected neural network for multi-class classification from scratch.'
          },
          {
            id: 'ds-t3-2',
            title: 'Convolutional Neural Networks (CNNs) & Modern Backbones',
            duration: '10 Hours',
            summary: 'Convolutions, stride, padding, pooling, receptive fields, residual skip connections (ResNet), and efficient architectures (ConvNeXt, MobileNet).',
            keyTakeaways: ['Overcome vanishing gradients with residual connections', 'Design parameter-efficient spatial feature extractors', 'Inspect convolutional filter feature maps visually'],
            handsOnLab: 'Implement ResNet-18 architecture with custom residual blocks and train on CIFAR-100.'
          },
          {
            id: 'ds-t3-3',
            title: 'Transfer Learning, Fine-Tuning & Data Augmentation',
            duration: '10 Hours',
            summary: 'Pretrained ImageNet weights, freezing feature extractors, progressive unfreezing, Albumentations library, and test-time augmentation (TTA).',
            keyTakeaways: ['Achieve high accuracy on small datasets with transfer learning', 'Avoid catastrophic forgetting during fine-tuning', 'Apply advanced augmentations (MixUp, CutMix)'],
            handsOnLab: 'Fine-tune a pretrained Vision Transformer (ViT) on a rare skin lesion diagnostic dataset.'
          },
          {
            id: 'ds-t3-4',
            title: 'Object Detection & Semantic Segmentation Fundamentals',
            duration: '10 Hours',
            summary: 'Bounding box regression, IoU, non-max suppression (NMS), YOLO architecture principles, and U-Net for pixel-wise segmentation.',
            keyTakeaways: ['Understand single-stage vs two-stage detector pipelines', 'Compute mean Average Precision (mAP@50-95)', 'Implement encoder-decoder skip connections for segmentation'],
            handsOnLab: 'Train a YOLOv8 model for real-time safety equipment detection in manufacturing plants.'
          }
        ]
      },
      {
        id: 'ds-m4',
        moduleNumber: 4,
        title: 'Natural Language Processing & Generative AI (LLMs)',
        duration: '3.5 Weeks • 40 Hours',
        topicsCount: 4,
        description: 'Explore text processing, embeddings, Self-Attention mechanism, Transformer architecture, Hugging Face, RAG pipelines, and Agent frameworks.',
        projectHeadline: 'Enterprise Knowledge Assistant with Hybrid Retrieval-Augmented Generation (RAG)',
        topics: [
          {
            id: 'ds-t4-1',
            title: 'Text Embeddings & Vector Databases',
            duration: '10 Hours',
            summary: 'Word2Vec, contextual embeddings (BGE, OpenAI text-embedding-3), cosine similarity, vector indexing algorithms (HNSW, IVF), and Vector DBs.',
            keyTakeaways: ['Understand vector geometry in semantic search', 'Compare dense semantic retrieval vs BM25 sparse keyword search', 'Index millions of vectors with Pinecone and Milvus'],
            handsOnLab: 'Build a semantic patent search engine with HNSW indexing and cross-encoder reranking.'
          },
          {
            id: 'ds-t4-2',
            title: 'The Transformer Architecture & Attention Mechanism',
            duration: '10 Hours',
            summary: 'Scaled dot-product attention, multi-head attention, positional encodings, Encoder-Decoder vs Decoder-Only (GPT) architectures.',
            keyTakeaways: ['Code multi-head self-attention in 50 lines of PyTorch', 'Understand causal masking in auto-regressive generation', 'Explain KV-caching and inference memory footprints'],
            handsOnLab: 'Construct a mini-GPT decoder-only transformer and train it to generate text.'
          },
          {
            id: 'ds-t4-3',
            title: 'Fine-Tuning LLMs with LoRA & QLoRA',
            duration: '10 Hours',
            summary: 'Instruction fine-tuning, Low-Rank Adaptation (LoRA), 4-bit quantization with bitsandbytes, PEFT, and alignment (DPO, RLHF).',
            keyTakeaways: ['Fine-tune open-weights models (Llama 3 / Mistral) on a single GPU', 'Prepare instruction-response datasets for domain adaptation', 'Evaluate generation quality with ROUGE, BLEU, and LLM-as-a-judge'],
            handsOnLab: 'Fine-tune a 7B parameter open-source LLM for corporate legal contract summarization using QLoRA.'
          },
          {
            id: 'ds-t4-4',
            title: 'Retrieval-Augmented Generation (RAG) & Autonomous AI Agents',
            duration: '10 Hours',
            summary: 'Chunking strategies, hybrid search, HyDE, multi-query expansion, LangChain/LlamaIndex, Tool calling, and ReAct agent patterns.',
            keyTakeaways: ['Reduce hallucinations with grounded factual retrieval', 'Build multi-step autonomous agents that execute SQL and search APIs', 'Implement guardrails against prompt injection and toxic outputs'],
            handsOnLab: 'Develop a production RAG system querying 10,000 corporate financial 10-K SEC filings with source citations.'
          }
        ]
      },
      {
        id: 'ds-m5',
        moduleNumber: 5,
        title: 'Production MLOps, CI/CD & Model Serving',
        duration: '2 Weeks • 20 Hours',
        topicsCount: 3,
        description: 'Deploy models reliably into production: FastAPI REST microservices, Docker containerization, MLflow experiment tracking, and drift detection.',
        projectHeadline: 'Scalable Containerized Real-Time Model Serving Microservice with Automated Retraining',
        topics: [
          {
            id: 'ds-t5-1',
            title: 'Model Tracking & Versioning with MLflow',
            duration: '6 Hours',
            summary: 'Parameters, metrics, artifacts, model registry, stage transitions (Staging -> Production), and reproducible runs.',
            keyTakeaways: ['Track thousands of experimental runs effortlessly', 'Govern model versions across engineering teams', 'Package models into reproducible MLflow flavors'],
            handsOnLab: 'Set up an MLflow tracking server and log hyperparameter search runs automatically.'
          },
          {
            id: 'ds-t5-2',
            title: 'High-Throughput Model Serving with FastAPI & Docker',
            duration: '7 Hours',
            summary: 'Asynchronous endpoints, Pydantic data validation schemas, batch inference vs streaming, multi-stage Dockerfiles, and Gunicorn/Uvicorn.',
            keyTakeaways: ['Build low-latency inference REST APIs', 'Containerize complex PyTorch models into minimal images', 'Handle concurrent request spikes with worker pools'],
            handsOnLab: 'Containerize an ML scoring service with health checks and deploy with docker-compose.'
          },
          {
            id: 'ds-t5-3',
            title: 'Continuous Monitoring: Data Drift & Concept Drift',
            duration: '7 Hours',
            summary: 'Evidently AI, Kolmogorov-Smirnov statistical tests, population stability index (PSI), automated alerting, and shadow deployment patterns.',
            keyTakeaways: ['Detect silent model degradation before users notice', 'Trigger automated retraining jobs on distribution shift', 'Design safe canary and blue-green model rollout policies'],
            handsOnLab: 'Simulate production data drift and configure an automated alert & retraining trigger.'
          }
        ]
      },
      {
        id: 'ds-m6',
        moduleNumber: 6,
        title: 'Industry Capstone & AI Systems Architecture Review',
        duration: '1.5 Weeks • 20 Hours',
        topicsCount: 2,
        description: 'Architect and defend an enterprise AI solution in front of a panel of Senior AI Architects and Engineering Leaders.',
        projectHeadline: 'End-to-End Enterprise Multimodal AI Platform Deployed to Cloud',
        topics: [
          {
            id: 'ds-t6-1',
            title: 'Capstone Defense & Code Review',
            duration: '10 Hours',
            summary: 'End-to-end defense covering problem framing, EDA, modeling trade-offs, deployment architecture, and business ROI metrics.',
            keyTakeaways: ['Defend technical architecture decisions rigorously', 'Quantify latency, cost per 1k inferences, and accuracy tradeoffs', 'Publish a production-grade portfolio showcase'],
            handsOnLab: 'Complete final cloud deployment and present live demonstration to industry mentors.'
          },
          {
            id: 'ds-t6-2',
            title: 'Machine Learning System Design Interview Mastery',
            duration: '10 Hours',
            summary: 'Deconstruct classic ML system design problems: Recommendation feeds, Search ranking, Video streaming optimization, and ad click prediction.',
            keyTakeaways: ['Structure answers in 45-minute technical interviews', 'Design scalable two-tower retrieval and ranking pipelines', 'Balance latency, throughput, and model freshness constraints'],
            handsOnLab: 'Conduct 2 recorded mock ML system design interviews with detailed scorecard evaluations.'
          }
        ]
      }
    ]
  },
  {
    id: 'course-sf',
    slug: 'snowflake',
    title: 'Snowflake Data & AI Engineering',
    subtitle: 'From enterprise data pipelines to production-ready AI agents',
    tagline: 'A practical, industry-oriented curriculum covering the design, development, deployment and operation of modern Snowflake data platforms, machine learning solutions and enterprise AI applications.',
    badge: '40% Data Eng • 60% AI',
    duration: '12 Modules • Applied Projects',
    level: 'Intermediate to Senior (4–5 Yrs Aligned)',
    colorScheme: {
      primary: 'var(--track-sf-primary)',
      secondary: 'var(--track-sf-text)',
      gradient: 'linear-gradient(135deg, var(--track-sf-primary) 0%, var(--track-sf-text) 100%)',
      border: 'var(--track-sf-border)',
      bgGlow: 'var(--track-sf-soft)',
      chipBg: 'var(--track-sf-soft)',
      chipText: 'var(--track-sf-text)',
    },
    compositionSplit: [
      { label: 'Data Engineering', percentage: 40, accent: 'secondary' },
      { label: 'ML, Generative AI & Agentic AI', percentage: 60, accent: 'primary' },
    ],
    tools: [
      'SQL & Python',
      'Snowflake & Snowpipe',
      'Streams, Tasks & Dynamic Tables',
      'Snowpark & dbt',
      'Snowflake ML & Feature Store',
      'Cortex AI, Search & Analyst',
      'Cortex Agents, LangGraph & MCP',
      'Streamlit, FastAPI & TruLens',
    ],
    overview: 'From enterprise data pipelines to production-ready AI agents: build automated cloud data foundations in Part A (40% Data Engineering) and operationalize Snowflake ML, Cortex AI, RAG, Semantic Views, Agentic AI, and Model Context Protocol (MCP) in Part B (60% AI Engineering).',
    careerRoles: [
      'Snowflake Data & AI Engineer',
      'Enterprise AI / Agentic Systems Architect',
      'Snowflake ML & GenAI Platform Engineer',
      'Senior Cloud Data Engineer',
    ],
    prerequisites: 'Working knowledge of SQL and Python fundamentals; aligned to engineers with 4–5 years of experience.',
    modules: [
      {
        id: 'sf-m1',
        moduleNumber: 1,
        partLabel: 'PART A / DATA ENGINEERING',
        sectionGroup: 'Data Engineering Foundations',
        title: 'SQL and Python for Data Engineering',
        duration: 'Module 01 • 4 Topics',
        topicsCount: 4,
        description: 'Build strong relational querying, business analytics, Python data processing, and REST API automation skills for Snowflake pipelines.',
        projectHeadline: 'Automated REST API Ingestion & Python Connector Pipeline',
        topics: [
          {
            id: 'sf-t1-1',
            title: 'SQL fundamentals, advanced queries, CTEs and window functions',
            duration: 'Core Topic',
            summary: 'Master foundational and advanced SQL querying patterns including multi-table joins, modular CTEs, and analytical window functions.',
            keyTakeaways: [
              'Write complex analytical queries with CTEs and window frames',
              'Structure multi-stage SQL transformations cleanly',
              'Apply ranking, lead/lag, and rolling aggregations'
            ],
            handsOnLab: 'Author analytical CTE and window-function queries across enterprise transactional tables.'
          },
          {
            id: 'sf-t1-2',
            title: 'Business analytics and complex SQL problem-solving',
            duration: 'Core Topic',
            summary: 'Translate real business metrics, cohort retention, and reconciliation requirements into accurate, testable SQL.',
            keyTakeaways: [
              'Decompose multi-step business logic into SQL stages',
              'Solve complex KPI, funnel, and deduplication problems',
              'Verify edge cases across nulls, ties, and date boundaries'
            ],
            handsOnLab: 'Solve timed business analytics SQL scenarios on Customer 360 metrics.'
          },
          {
            id: 'sf-t1-3',
            title: 'Python programming, Pandas, NumPy and file processing',
            duration: 'Core Topic',
            summary: 'Process structured and semi-structured files programmatically with Python, Pandas DataFrames, and NumPy vectorization.',
            keyTakeaways: [
              'Parse CSV, JSON, and Parquet files reliably in Python',
              'Clean and transform tabular datasets with Pandas and NumPy',
              'Build modular, reusable Python data engineering scripts'
            ],
            handsOnLab: 'Build a Python file validation and transformation utility for batch landing files.'
          },
          {
            id: 'sf-t1-4',
            title: 'REST API integration, Snowflake Python Connector and automation',
            duration: 'Core Topic',
            summary: 'Connect external SaaS APIs directly to Snowflake using Python requests and the official Snowflake Python Connector.',
            keyTakeaways: [
              'Authenticate and paginate external REST APIs',
              'Execute parameterized Snowflake queries from Python',
              'Automate recurring ingestion and operational scripts'
            ],
            handsOnLab: 'Ingest live REST API payloads into Snowflake landing tables using the Snowflake Python Connector.'
          }
        ]
      },
      {
        id: 'sf-m2',
        moduleNumber: 2,
        partLabel: 'PART A / DATA ENGINEERING',
        sectionGroup: 'Data Engineering Foundations',
        title: 'Snowflake Architecture and Cloud Integration',
        duration: 'Module 02 • 4 Topics',
        topicsCount: 4,
        description: 'Master Snowflake decoupled storage and compute, multi-cloud stages, Snowpipe ingestion, Time Travel, and cost optimization.',
        projectHeadline: 'Multi-Cloud AWS S3 Automated Snowpipe & Cost-Optimized Warehouse Setup',
        topics: [
          {
            id: 'sf-t2-1',
            title: 'Snowflake architecture, virtual warehouses, storage and database objects',
            duration: 'Core Topic',
            summary: 'Understand Snowflake three-layer architecture (storage, compute, cloud services), micro-partitions, warehouse sizing, and core objects.',
            keyTakeaways: [
              'Configure virtual warehouses with auto-suspend and scaling policies',
              'Understand micro-partition pruning and clustering behavior',
              'Manage databases, schemas, tables, and views effectively'
            ],
            handsOnLab: 'Provision workload-isolated virtual warehouses and inspect micro-partition pruning.'
          },
          {
            id: 'sf-t2-2',
            title: 'Stages, file formats and structured/semi-structured data processing',
            duration: 'Core Topic',
            summary: 'Configure internal and external stages, reusable file formats, and query VARIANT/JSON data natively.',
            keyTakeaways: [
              'Define named file formats for CSV, JSON, and Parquet',
              'Load and flatten nested semi-structured payloads with LATERAL FLATTEN',
              'Validate staged files prior to table ingestion'
            ],
            handsOnLab: 'Load and flatten nested JSON event streams into relational Snowflake tables.'
          },
          {
            id: 'sf-t2-3',
            title: 'Multi Cloud integration and automated ingestion using Snowpipe',
            duration: 'Core Topic',
            summary: 'Set up secure cloud storage integrations (AWS S3 / cloud object storage) and continuous serverless ingestion with Snowpipe.',
            keyTakeaways: [
              'Configure IAM-based storage integrations without static keys',
              'Automate event-driven ingestion using Snowpipe',
              'Monitor pipe health and ingestion latency'
            ],
            handsOnLab: 'Configure AWS S3 Storage Integration and auto-ingest Snowpipe for continuous file loads.'
          },
          {
            id: 'sf-t2-4',
            title: 'Time Travel, zero-copy cloning, data sharing and cost optimization',
            duration: 'Core Topic',
            summary: 'Leverage Snowflake native lifecycle features for instant recovery, zero-storage dev clones, secure sharing, and credit governance.',
            keyTakeaways: [
              'Restore dropped or modified data using Time Travel and UNDROP',
              'Spin up instant dev/test environments via zero-copy cloning',
              'Share live data securely and monitor credit consumption'
            ],
            handsOnLab: 'Execute Time Travel point-in-time recovery, clone a prod schema, and audit credit spend.'
          }
        ]
      },
      {
        id: 'sf-m3',
        moduleNumber: 3,
        partLabel: 'PART A / DATA ENGINEERING',
        sectionGroup: 'Data Engineering Foundations',
        title: 'Advanced Data Engineering and Data Modeling',
        duration: 'Module 03 • 5 Topics',
        topicsCount: 5,
        description: 'Architect Medallion ETL/ELT pipelines with CDC Streams, Tasks, Dynamic Tables, dimensional modeling, Snowpark Python, and data quality.',
        projectHeadline: 'Medallion Customer 360 Incremental Pipeline with Dynamic Tables & Snowpark',
        topics: [
          {
            id: 'sf-t3-1',
            title: 'Enterprise ETL/ELT and medallion architecture (Bronze, Silver, Gold)',
            duration: 'Core Topic',
            summary: 'Design layered Bronze (raw), Silver (cleansed/conformed), and Gold (analytics-ready) data platforms.',
            keyTakeaways: [
              'Separate raw ingestion from conformed business logic',
              'Design idempotent, replayable ELT pipelines across layers',
              'Establish clear contracts for downstream BI and ML consumers'
            ],
            handsOnLab: 'Implement a 3-layer Bronze/Silver/Gold schema pipeline in Snowflake.'
          },
          {
            id: 'sf-t3-2',
            title: 'CDC, Streams, Tasks, Dynamic Tables and incremental MERGE processing',
            duration: 'Core Topic',
            summary: 'Build automated incremental pipelines combining Streams for CDC, Task DAGs, declarative Dynamic Tables, and MERGE statements.',
            keyTakeaways: [
              'Capture inserts, updates, and deletes via Snowflake Streams',
              'Orchestrate scheduled Task DAGs and declarative Dynamic Tables',
              'Write atomic, idempotent incremental MERGE upserts'
            ],
            handsOnLab: 'Build a declarative Dynamic Table pipeline paired with Stream/Task CDC processing.'
          },
          {
            id: 'sf-t3-3',
            title: 'Dimensional modeling, star schema and slowly changing dimensions',
            duration: 'Core Topic',
            summary: 'Construct enterprise star schemas with conformed fact and dimension tables and SCD Type 1 / Type 2 historical tracking.',
            keyTakeaways: [
              'Design high-performance fact and dimension tables',
              'Implement SCD Type 2 history with effective timestamps',
              'Build unified Customer 360 analytical data marts'
            ],
            handsOnLab: 'Implement an SCD Type 2 Customer 360 dimension pipeline.'
          },
          {
            id: 'sf-t3-4',
            title: 'Snowpark Python, UDFs, stored procedures and data transformations',
            duration: 'Core Topic',
            summary: 'Execute Python DataFrame transformations, custom UDFs, and stored procedures directly inside Snowflake compute.',
            keyTakeaways: [
              'Write lazy pushdown transformations with Snowpark DataFrames',
              'Build scalar and vectorized Python UDFs',
              'Encapsulate pipeline orchestration inside stored procedures'
            ],
            handsOnLab: 'Refactor a multi-step Silver-to-Gold transformation using Snowpark Python and UDFs.'
          },
          {
            id: 'sf-t3-5',
            title: 'Data quality, reconciliation and pipeline monitoring',
            duration: 'Core Topic',
            summary: 'Enforce automated row-count reconciliation, schema assertions, anomaly checks, and pipeline health observability.',
            keyTakeaways: [
              'Detect missing batches, duplicates, and referential drift',
              'Implement automated source-to-target reconciliation checks',
              'Log pipeline metrics and alert on SLA breaches'
            ],
            handsOnLab: 'Build an automated data quality & reconciliation framework for Bronze-to-Gold tables.'
          }
        ]
      },
      {
        id: 'sf-m4',
        moduleNumber: 4,
        partLabel: 'PART A / DATA ENGINEERING',
        sectionGroup: 'Data Engineering Foundations',
        title: 'Security, Governance and DataOps',
        duration: 'Module 04 • 4 Topics',
        topicsCount: 4,
        description: 'Implement enterprise RBAC, masking, row access policies, dbt CI/CD workflows, performance tuning, and operational recovery.',
        projectHeadline: 'Governed Multi-Environment dbt & RBAC DataOps Pipeline',
        topics: [
          {
            id: 'sf-t4-1',
            title: 'RBAC, data masking, row access policies and data governance',
            duration: 'Core Topic',
            summary: 'Design least-privilege role hierarchies, dynamic column masking for PII, and tenant/region row access policies.',
            keyTakeaways: [
              'Structure functional and access roles without privilege gaps',
              'Apply dynamic data masking and tag-based PII governance',
              'Enforce row-level security dynamically across shared tables'
            ],
            handsOnLab: 'Configure RBAC roles, dynamic PII masking, and row access policies on Customer 360.'
          },
          {
            id: 'sf-t4-2',
            title: 'dbt transformations, Git, GitHub and CI/CD',
            duration: 'Core Topic',
            summary: 'Version-control SQL transformations in dbt, automate schema tests, and run GitHub CI/CD pipelines across pull requests.',
            keyTakeaways: [
              'Structure modular dbt staging, intermediate, and mart models',
              'Enforce automated dbt tests and documentation lineage',
              'Automate PR validation and production deployment via GitHub Actions'
            ],
            handsOnLab: 'Deploy a GitHub Actions CI/CD workflow running dbt build and tests against Snowflake.'
          },
          {
            id: 'sf-t4-3',
            title: 'Environment management, production deployment and performance tuning',
            duration: 'Core Topic',
            summary: 'Manage dev/staging/prod promotion, query profile diagnostics, clustering keys, and search optimization.',
            keyTakeaways: [
              'Promote schema and code changes safely across environments',
              'Diagnose spilling, pruning, and join bottlenecks in Query Profile',
              'Optimize warehouse sizing and clustering for SLA targets'
            ],
            handsOnLab: 'Profile and tune slow analytical queries across multi-million-row tables.'
          },
          {
            id: 'sf-t4-4',
            title: 'Pipeline troubleshooting, recovery and operational best practices',
            duration: 'Core Topic',
            summary: 'Handle failed Tasks/Snowpipe loads, dead-letter records, backfill replays, and production incident runbooks.',
            keyTakeaways: [
              'Diagnose failed loads and task executions rapidly',
              'Execute safe idempotent backfills without duplicating data',
              'Standardize operational alerts and runbook procedures'
            ],
            handsOnLab: 'Simulate a partial pipeline failure and execute a clean recovery and backfill.'
          }
        ]
      },
      {
        id: 'sf-m5',
        moduleNumber: 5,
        partLabel: 'PART B / AI ENGINEERING',
        sectionGroup: 'Machine Learning & Generative AI',
        title: 'Machine Learning and Snowflake ML',
        duration: 'Module 05 • 5 Topics',
        topicsCount: 5,
        description: 'Build, register, deploy, and monitor predictive ML models natively inside Snowflake using Snowpark ML, Feature Store, and Model Registry.',
        projectHeadline: 'End-to-End Churn & Forecasting Pipeline in Snowflake ML',
        topics: [
          {
            id: 'sf-t5-1',
            title: 'Machine learning fundamentals and predictive analytics',
            duration: 'Core Topic',
            summary: 'Frame supervised and unsupervised business problems, train/validation/test splits, leakage prevention, and baseline modeling.',
            keyTakeaways: [
              'Translate business use cases into ML objectives',
              'Prevent data leakage across temporal splits',
              'Establish reproducible baseline evaluation workflows'
            ],
            handsOnLab: 'Frame a customer churn and revenue forecasting problem on Gold-layer tables.'
          },
          {
            id: 'sf-t5-2',
            title: 'Feature engineering, regression, classification, clustering and forecasting',
            duration: 'Core Topic',
            summary: 'Engineer predictive features and train models for customer segmentation, churn classification, regression, and time-series forecasting.',
            keyTakeaways: [
              'Build scalable feature transformations in Snowpark',
              'Train segmentation, classification, regression, and forecasting models',
              'Tune hyperparameters for generalization'
            ],
            handsOnLab: 'Train customer segmentation and churn prediction models using Snowflake ML.'
          },
          {
            id: 'sf-t5-3',
            title: 'Model training, evaluation and explainability',
            duration: 'Core Topic',
            summary: 'Evaluate model performance with ROC-AUC, PR-AUC, RMSE, calibration, and feature attribution / explainability.',
            keyTakeaways: [
              'Select metrics aligned to business cost and class imbalance',
              'Generate global and local feature importance explanations',
              'Compare candidate models systematically'
            ],
            handsOnLab: 'Evaluate candidate churn models and inspect feature importance drivers.'
          },
          {
            id: 'sf-t5-4',
            title: 'Snowflake ML and Snowpark; Feature Store and Model Registry',
            duration: 'Core Topic',
            summary: 'Manage reusable features in Snowflake Feature Store and version, govern, and promote models in Snowflake Model Registry.',
            keyTakeaways: [
              'Publish and serve consistent training/inference features via Feature Store',
              'Version models, metrics, and signatures in Model Registry',
              'Promote validated models across dev and prod stages'
            ],
            handsOnLab: 'Register features in Snowflake Feature Store and version models in Model Registry.'
          },
          {
            id: 'sf-t5-5',
            title: 'Model deployment, inference, monitoring and end-to-end MLOps',
            duration: 'Core Topic',
            summary: 'Run automated batch and warehouse inference, monitor prediction drift, and automate retraining pipelines.',
            keyTakeaways: [
              'Execute scalable SQL and Python batch inference in Snowflake',
              'Track feature drift and prediction quality over time',
              'Automate end-to-end MLOps retraining and promotion workflows'
            ],
            handsOnLab: 'Deploy scheduled inference scoring and automated drift monitoring in Snowflake.'
          }
        ]
      },
      {
        id: 'sf-m6',
        moduleNumber: 6,
        partLabel: 'PART B / AI ENGINEERING',
        sectionGroup: 'Machine Learning & Generative AI',
        title: 'Generative AI and Snowflake Cortex AI',
        duration: 'Module 06 • 6 Topics',
        topicsCount: 6,
        description: 'Harness LLMs, prompt & context engineering, Snowflake Cortex AI Functions, and Document AI for governed enterprise GenAI workflows.',
        projectHeadline: 'Automated Document & Sentiment Enrichment Pipeline with Cortex AI',
        topics: [
          {
            id: 'sf-t6-1',
            title: 'Large language models, Transformers, embeddings and tokenization',
            duration: 'Core Topic',
            summary: 'Understand Transformer architecture foundations, tokenization mechanics, context windows, and dense text embeddings.',
            keyTakeaways: [
              'Explain attention, context limits, and token pricing mechanics',
              'Select appropriate foundation models for latency vs reasoning',
              'Understand how embeddings represent semantic similarity'
            ],
            handsOnLab: 'Benchmark token usage, embeddings, and completions across Cortex foundation models.'
          },
          {
            id: 'sf-t6-2',
            title: 'Prompt and context engineering',
            duration: 'Core Topic',
            summary: 'Design reliable system prompts, few-shot examples, structured JSON outputs, and dynamic context assembly.',
            keyTakeaways: [
              'Craft deterministic prompts with schema-constrained outputs',
              'Manage context injection and instruction hierarchy',
              'Iterate systematically on prompt reliability'
            ],
            handsOnLab: 'Build structured JSON extraction prompts for noisy customer support transcripts.'
          },
          {
            id: 'sf-t6-3',
            title: 'Snowflake Cortex AI architecture and LLM integration',
            duration: 'Core Topic',
            summary: 'Run serverless LLM inference directly inside Snowflake governance boundaries without moving sensitive enterprise data.',
            keyTakeaways: [
              'Call Cortex LLM functions natively from SQL and Python',
              'Keep enterprise data within Snowflake RBAC and security perimeters',
              'Integrate Cortex completions into data pipelines'
            ],
            handsOnLab: 'Invoke Cortex AI models directly from SQL and Snowpark workflows.'
          },
          {
            id: 'sf-t6-4',
            title: 'AI Functions: classification, sentiment, summarization and extraction',
            duration: 'Core Topic',
            summary: 'Apply Snowflake Cortex task-specific AI SQL functions at scale for classification, sentiment scoring, summarization, and entity extraction.',
            keyTakeaways: [
              'Run bulk sentiment and ticket classification directly in SQL',
              'Summarize long customer interactions into structured insights',
              'Extract entities and attributes into analytical columns'
            ],
            handsOnLab: 'Enrich 100k customer reviews with Cortex sentiment, topic classification, and summaries.'
          },
          {
            id: 'sf-t6-5',
            title: 'Document AI, intelligent document processing and AI enrichment pipelines',
            duration: 'Core Topic',
            summary: 'Extract structured fields from unstructured PDFs, invoices, and contracts using Snowflake Document AI and automated enrichment.',
            keyTakeaways: [
              'Parse invoices, contracts, and forms with Document AI',
              'Automate unstructured-to-structured ingestion pipelines',
              'Combine confidence scoring with human review thresholds'
            ],
            handsOnLab: 'Build an automated PDF invoice and contract extraction pipeline with Document AI.'
          },
          {
            id: 'sf-t6-6',
            title: 'Generative AI application development',
            duration: 'Core Topic',
            summary: 'Design end-to-end GenAI applications powered by Cortex AI services, streaming responses, and governed data access.',
            keyTakeaways: [
              'Connect Cortex inference to user-facing workflows',
              'Manage latency, error handling, and response formatting',
              'Combine structured tables with generative summaries'
            ],
            handsOnLab: 'Build a governed executive briefing generator backed by Cortex AI.'
          }
        ]
      },
      {
        id: 'sf-m7',
        moduleNumber: 7,
        partLabel: 'PART B / AI ENGINEERING',
        sectionGroup: 'Machine Learning & Generative AI',
        title: 'RAG and Cortex Search',
        duration: 'Module 07 • 5 Topics',
        topicsCount: 5,
        description: 'Architect enterprise Retrieval-Augmented Generation with chunking, hybrid search, Cortex Search services, reranking, and source citations.',
        projectHeadline: 'Enterprise Document Knowledge Assistant with Hybrid Cortex Search',
        topics: [
          {
            id: 'sf-t7-1',
            title: 'Retrieval-Augmented Generation (RAG) architecture',
            duration: 'Core Topic',
            summary: 'Ground LLM responses in enterprise documents using ingestion, indexing, retrieval, and citation-aware synthesis.',
            keyTakeaways: [
              'Design ingestion-time vs query-time RAG workflows',
              'Eliminate stale or ungrounded LLM answers',
              'Architect access-controlled enterprise knowledge retrieval'
            ],
            handsOnLab: 'Design an end-to-end RAG blueprint over corporate policy and engineering docs.'
          },
          {
            id: 'sf-t7-2',
            title: 'Embedding models, vector databases, document parsing and chunking',
            duration: 'Core Topic',
            summary: 'Parse complex PDFs/docs, evaluate chunking strategies (fixed, recursive, semantic), and generate dense embeddings.',
            keyTakeaways: [
              'Preserve document headers, tables, and section context in chunks',
              'Choose chunk size and overlap for retrieval precision',
              'Compare embedding models and vector storage tradeoffs'
            ],
            handsOnLab: 'Build a document parser and chunking benchmark pipeline over multi-page PDFs.'
          },
          {
            id: 'sf-t7-3',
            title: 'Semantic, keyword and hybrid search; document indexing',
            duration: 'Core Topic',
            summary: 'Combine dense vector similarity with sparse keyword matching (BM25) for high-recall hybrid document retrieval.',
            keyTakeaways: [
              'Understand where semantic search excels vs exact keyword matching',
              'Fuse semantic and lexical scores in hybrid retrieval',
              'Maintain incremental document indexes on source updates'
            ],
            handsOnLab: 'Compare semantic-only vs hybrid search recall across technical SKUs and prose.'
          },
          {
            id: 'sf-t7-4',
            title: 'Cortex Search service development, metadata filters and reranking',
            duration: 'Core Topic',
            summary: 'Deploy managed Snowflake Cortex Search services with automatic indexing, metadata filtering, and semantic reranking.',
            keyTakeaways: [
              'Create and refresh Cortex Search services declaratively',
              'Filter retrieval results by tenant, department, or date metadata',
              'Boost top-K precision with built-in reranking'
            ],
            handsOnLab: 'Deploy a Cortex Search service with role/department metadata filtering.'
          },
          {
            id: 'sf-t7-5',
            title: 'Enterprise knowledge assistants, source citations and retrieval evaluation',
            duration: 'Core Topic',
            summary: 'Build grounded knowledge assistants returning verifiable source citations and measure retrieval precision/recall.',
            keyTakeaways: [
              'Attach inline document and page citations to every answer',
              'Evaluate context precision, recall, and groundedness',
              'Handle out-of-scope queries gracefully'
            ],
            handsOnLab: 'Build a citation-backed enterprise Q&A assistant using Cortex Search and evaluate top-K recall.'
          }
        ]
      },
      {
        id: 'sf-m8',
        moduleNumber: 8,
        partLabel: 'PART B / AI ENGINEERING',
        sectionGroup: 'Machine Learning & Generative AI',
        title: 'Semantic Engineering and Cortex Analyst',
        duration: 'Module 08 • 6 Topics',
        topicsCount: 6,
        description: 'Deliver accurate natural-language-to-SQL conversational BI using Snowflake Semantic Views, YAML semantic models, and Cortex Analyst.',
        projectHeadline: 'Conversational Enterprise BI Powered by Semantic Views & Cortex Analyst',
        topics: [
          {
            id: 'sf-t8-1',
            title: 'Natural language to SQL (NL2SQL), semantic layers and business metrics',
            duration: 'Core Topic',
            summary: 'Bridge the gap between ambiguous business questions and governed, deterministic analytical SQL.',
            keyTakeaways: [
              'Understand why raw schemas fail in naive NL2SQL systems',
              'Standardize KPI definitions inside a semantic layer',
              'Disambiguate business synonyms and time grains'
            ],
            handsOnLab: 'Audit common NL2SQL failure modes and map canonical business KPIs.'
          },
          {
            id: 'sf-t8-2',
            title: 'Snowflake Semantic Views and YAML semantic models',
            duration: 'Core Topic',
            summary: 'Author Snowflake Semantic Views and structured YAML semantic specifications for enterprise data marts.',
            keyTakeaways: [
              'Define logical tables, descriptions, and synonyms in YAML',
              'Deploy native Snowflake Semantic Views',
              'Version-control semantic models alongside dbt transformations'
            ],
            handsOnLab: 'Author a complete YAML semantic model and Semantic View over Gold-layer sales data.'
          },
          {
            id: 'sf-t8-3',
            title: 'Dimensions, facts, relationships and verified queries',
            duration: 'Core Topic',
            summary: 'Model joins, relationships, measures, time dimensions, and Verified Query Repositories (VQR) for trusted SQL generation.',
            keyTakeaways: [
              'Separate dimensions, facts, and derived metrics cleanly',
              'Declare safe join paths to prevent fan-out errors',
              'Curate verified queries to anchor complex analytical patterns'
            ],
            handsOnLab: 'Add join relationships and verified SQL examples to boost NL2SQL reliability.'
          },
          {
            id: 'sf-t8-4',
            title: 'Cortex Analyst development and REST API integration',
            duration: 'Core Topic',
            summary: 'Integrate Snowflake Cortex Analyst via REST APIs and Python applications for multi-turn analytical querying.',
            keyTakeaways: [
              'Call Cortex Analyst REST endpoints with semantic model references',
              'Handle multi-turn follow-up questions and clarifications',
              'Execute generated SQL safely and return structured datasets'
            ],
            handsOnLab: 'Build a Python client calling the Cortex Analyst REST API over a Semantic View.'
          },
          {
            id: 'sf-t8-5',
            title: 'Conversational business intelligence and analytical reasoning',
            duration: 'Core Topic',
            summary: 'Design conversational BI experiences combining natural-language answers, generated SQL transparency, and dynamic charts.',
            keyTakeaways: [
              'Surface generated SQL and assumptions for analyst trust',
              'Support multi-step drill-downs and variance explanations',
              'Handle ambiguous metrics with guided disambiguation'
            ],
            handsOnLab: 'Create an interactive conversational BI interface displaying SQL, tables, and charts.'
          },
          {
            id: 'sf-t8-6',
            title: 'SQL accuracy, semantic validation and evaluation',
            duration: 'Core Topic',
            summary: 'Build benchmark question sets to validate generated SQL equivalence, result accuracy, and semantic coverage.',
            keyTakeaways: [
              'Measure execution accuracy vs exact-match SQL scoring',
              'Detect missing synonyms or ambiguous relationships',
              'Iterate on semantic definitions using evaluation failures'
            ],
            handsOnLab: 'Run an automated 30-question NL2SQL accuracy benchmark against Cortex Analyst.'
          }
        ]
      },
      {
        id: 'sf-m9',
        moduleNumber: 9,
        partLabel: 'PART B / AI ENGINEERING (CONTINUED)',
        sectionGroup: 'Agentic AI, Development & Deployment',
        title: 'Agentic AI and Cortex Agents',
        duration: 'Module 09 • 6 Topics',
        topicsCount: 6,
        description: 'Design single-agent and multi-agent systems with planning, tool calling, Cortex Agents, LangChain/LangGraph, and human-in-the-loop controls.',
        projectHeadline: 'Multi-Tool Enterprise Assistant Orchestrating Cortex Analyst & Cortex Search',
        topics: [
          {
            id: 'sf-t9-1',
            title: 'AI agent architecture, reasoning, planning, memory and tool calling',
            duration: 'Core Topic',
            summary: 'Understand core agentic loops: reasoning, step-by-step planning, short/long-term memory, and structured tool invocation.',
            keyTakeaways: [
              'Design reliable ReAct and plan-and-execute agent loops',
              'Manage conversation memory and intermediate tool state',
              'Define crisp, typed tool schemas for deterministic calling'
            ],
            handsOnLab: 'Implement a reasoning and tool-calling agent over structured and unstructured tools.'
          },
          {
            id: 'sf-t9-2',
            title: 'Single-agent and multi-agent design patterns; orchestration and workflows',
            duration: 'Core Topic',
            summary: 'Compare single-agent routers with multi-agent supervisor, hierarchical, and parallel workflow topologies.',
            keyTakeaways: [
              'Decide when a single agent suffices vs multi-agent specialization',
              'Design supervisor and handoff orchestration patterns',
              'Prevent infinite loops and bound execution steps'
            ],
            handsOnLab: 'Architect a supervisor multi-agent workflow separating SQL, document, and ML tasks.'
          },
          {
            id: 'sf-t9-3',
            title: 'Cortex Agents development and configuration',
            duration: 'Core Topic',
            summary: 'Build and configure native Snowflake Cortex Agents for governed planning and execution across Snowflake tools.',
            keyTakeaways: [
              'Configure Cortex Agent specifications, instructions, and tools',
              'Stream planning steps and tool responses cleanly',
              'Enforce Snowflake RBAC during agent execution'
            ],
            handsOnLab: 'Configure and deploy a native Snowflake Cortex Agent.'
          },
          {
            id: 'sf-t9-4',
            title: 'Integration of Cortex Analyst, Cortex Search and custom tools',
            duration: 'Core Topic',
            summary: 'Unify structured data querying (Cortex Analyst), document retrieval (Cortex Search), and custom Python/SQL/ML tools in one agent.',
            keyTakeaways: [
              'Route quantitative queries to Cortex Analyst and qualitative ones to Cortex Search',
              'Expose Snowflake ML predictions as callable agent tools',
              'Synthesize cross-tool evidence into cohesive answers'
            ],
            handsOnLab: 'Connect Cortex Analyst, Cortex Search, and a churn-scoring UDF into a single agent.'
          },
          {
            id: 'sf-t9-5',
            title: 'Introduction to LangChain and LangGraph',
            duration: 'Core Topic',
            summary: 'Build stateful, cyclic, and controllable agent graphs using LangChain primitives and LangGraph state machines.',
            keyTakeaways: [
              'Model agent state, nodes, and conditional edges in LangGraph',
              'Implement checkpointing, retries, and fallback branches',
              'Integrate Snowflake Cortex services inside LangGraph workflows'
            ],
            handsOnLab: 'Build a stateful multi-step research and analytics graph with LangGraph.'
          },
          {
            id: 'sf-t9-6',
            title: 'Human-in-the-loop workflows and enterprise AI automation',
            duration: 'Core Topic',
            summary: 'Add approval checkpoints, escalation triggers, and audit trails for high-impact enterprise agent actions.',
            keyTakeaways: [
              'Implement pause-and-approve human-in-the-loop gates',
              'Audit agent decisions before write or notification actions',
              'Design safe autonomous workflows for enterprise operations'
            ],
            handsOnLab: 'Add an interactive human approval gate before executing an automated action tool.'
          }
        ]
      },
      {
        id: 'sf-m10',
        moduleNumber: 10,
        partLabel: 'PART B / AI ENGINEERING (CONTINUED)',
        sectionGroup: 'Agentic AI, Development & Deployment',
        title: 'Model Context Protocol (MCP)',
        duration: 'Module 10 • 5 Topics',
        topicsCount: 5,
        description: 'Build and secure standardized MCP servers and clients using Python, FastMCP, and Snowflake-managed MCP servers for enterprise agents.',
        projectHeadline: 'Secure Enterprise MCP Server Exposing Snowflake Tools & Semantic Data',
        topics: [
          {
            id: 'sf-t10-1',
            title: 'MCP architecture: Host, Client and Server; Tools, Resources and Prompts',
            duration: 'Core Topic',
            summary: 'Understand the Model Context Protocol architecture separating Hosts, Clients, Servers, and the Tools/Resources/Prompts primitives.',
            keyTakeaways: [
              'Explain Host-Client-Server lifecycle and transport protocols',
              'Design clean MCP Tools, read-only Resources, and reusable Prompts',
              'Standardize AI tool discovery across heterogeneous agents'
            ],
            handsOnLab: 'Map an enterprise Snowflake toolkit into MCP Tools, Resources, and Prompts.'
          },
          {
            id: 'sf-t10-2',
            title: 'Custom MCP server and client development using Python and FastMCP',
            duration: 'Core Topic',
            summary: 'Implement custom MCP servers and clients in Python using FastMCP with typed schemas, validation, and structured responses.',
            keyTakeaways: [
              'Build modular Python MCP servers rapidly with FastMCP',
              'Implement MCP clients to discover and invoke remote tools',
              'Handle structured errors, timeouts, and schema validation'
            ],
            handsOnLab: 'Build a Python FastMCP server exposing Snowflake analytics and ML scoring tools.'
          },
          {
            id: 'sf-t10-3',
            title: 'Snowflake-managed MCP server integration',
            duration: 'Core Topic',
            summary: 'Connect agents to Snowflake-managed MCP endpoints to expose governed Cortex Search, Analyst, and SQL tools natively.',
            keyTakeaways: [
              'Configure Snowflake-managed MCP servers securely',
              'Expose Cortex Analyst and Cortex Search via standard MCP',
              'Eliminate bespoke glue code across agent clients'
            ],
            handsOnLab: 'Connect an agent client to a Snowflake-managed MCP server.'
          },
          {
            id: 'sf-t10-4',
            title: 'External AI agents and enterprise system integration',
            duration: 'Core Topic',
            summary: 'Integrate external AI agents, IDEs, and enterprise applications (CRM, ticketing, Slack) via standardized MCP connectors.',
            keyTakeaways: [
              'Connect external agent runtimes to Snowflake safely',
              'Combine Snowflake tools with external enterprise system MCP servers',
              'Maintain consistent contracts across multi-system workflows'
            ],
            handsOnLab: 'Orchestrate a cross-system workflow bridging Snowflake MCP and external enterprise tools.'
          },
          {
            id: 'sf-t10-5',
            title: 'Authentication, authorization and secure tool execution',
            duration: 'Core Topic',
            summary: 'Enforce OAuth/token authentication, scoped RBAC permissions, input sanitization, and least-privilege MCP tool execution.',
            keyTakeaways: [
              'Propagate user identity and RBAC scopes to MCP tool calls',
              'Restrict destructive operations and validate tool arguments',
              'Log every MCP invocation for enterprise security auditing'
            ],
            handsOnLab: 'Harden a FastMCP server with scoped authentication and role-based tool authorization.'
          }
        ]
      },
      {
        id: 'sf-m11',
        moduleNumber: 11,
        partLabel: 'PART B / AI ENGINEERING (CONTINUED)',
        sectionGroup: 'Agentic AI, Development & Deployment',
        title: 'AI Application Development and Deployment',
        duration: 'Module 11 • 5 Topics',
        topicsCount: 5,
        description: 'Build and ship production AI applications using Streamlit in Snowflake, FastAPI, Snowpark Container Services, security, and CI/CD.',
        projectHeadline: 'Production Conversational AI Assistant Deployed on Snowpark Container Services',
        topics: [
          {
            id: 'sf-t11-1',
            title: 'Streamlit in Snowflake, FastAPI and REST API integration',
            duration: 'Core Topic',
            summary: 'Build interactive frontends in Streamlit in Snowflake and scalable backend APIs with FastAPI and REST integrations.',
            keyTakeaways: [
              'Build responsive AI interfaces in Streamlit in Snowflake',
              'Expose asynchronous inference and agent APIs with FastAPI',
              'Connect frontend apps cleanly to backend AI services'
            ],
            handsOnLab: 'Build a FastAPI microservice and Streamlit UI communicating with Snowflake Cortex.'
          },
          {
            id: 'sf-t11-2',
            title: 'Conversational AI applications and interactive analytics dashboards',
            duration: 'Core Topic',
            summary: 'Combine chat interfaces, streaming agent reasoning, citations, and live KPI visualizations in unified dashboards.',
            keyTakeaways: [
              'Design intuitive chat + chart hybrid user experiences',
              'Maintain multi-turn session state cleanly',
              'Render SQL previews, citations, and interactive plots inline'
            ],
            handsOnLab: 'Create an interactive executive analytics & conversational assistant dashboard.'
          },
          {
            id: 'sf-t11-3',
            title: 'Integration of ML models, Cortex Analyst, Search and Agents',
            duration: 'Core Topic',
            summary: 'Unify predictive ML scores, natural-language BI, document search, and agentic reasoning inside one cohesive application.',
            keyTakeaways: [
              'Combine predictive ML forecasts with generative explanations',
              'Coordinate structured analytics and unstructured search results',
              'Handle partial failures cleanly in multi-service AI apps'
            ],
            handsOnLab: 'Integrate churn predictions, Cortex Analyst, and Cortex Search inside a unified app.'
          },
          {
            id: 'sf-t11-4',
            title: 'Application deployment on Snowflake and Snowpark Container Services',
            duration: 'Core Topic',
            summary: 'Deploy containerized AI services, FastAPI backends, and MCP servers directly inside Snowflake using Snowpark Container Services (SPCS).',
            keyTakeaways: [
              'Package AI services into Docker containers for SPCS',
              'Deploy and scale services inside Snowflake compute pools',
              'Keep sensitive data and inference workloads within the Snowflake boundary'
            ],
            handsOnLab: 'Containerize and deploy an AI agent service onto Snowpark Container Services.'
          },
          {
            id: 'sf-t11-5',
            title: 'Application security, scalability, performance optimization and CI/CD',
            duration: 'Core Topic',
            summary: 'Harden AI applications with secrets management, concurrency scaling, caching, and automated CI/CD release pipelines.',
            keyTakeaways: [
              'Manage secrets, service roles, and network rules securely',
              'Reduce response latency with caching and async execution',
              'Automate testing and zero-downtime deployments via CI/CD'
            ],
            handsOnLab: 'Configure automated CI/CD deployment and load-test an SPCS AI endpoint.'
          }
        ]
      },
      {
        id: 'sf-m12',
        moduleNumber: 12,
        partLabel: 'PART B / AI ENGINEERING (CONTINUED)',
        sectionGroup: 'Agentic AI, Development & Deployment',
        title: 'AI Evaluation, Guardrails and Observability',
        duration: 'Module 12 • 6 Topics',
        topicsCount: 6,
        description: 'Ensure enterprise reliability with TruLens & LLM-as-a-Judge evaluation, hallucination & prompt-injection guardrails, tracing, and cost tuning.',
        projectHeadline: 'Evaluated, Guardrailed & Traced Enterprise AI Agent Suite with TruLens',
        topics: [
          {
            id: 'sf-t12-1',
            title: 'LLM, RAG and agent evaluation frameworks; ground-truth datasets',
            duration: 'Core Topic',
            summary: 'Construct curated ground-truth evaluation datasets and apply systematic quality rubrics across RAG, NL2SQL, and agents.',
            keyTakeaways: [
              'Build golden question-answer and tool-trajectory datasets',
              'Measure RAG Triad (context relevance, groundedness, answer relevance)',
              'Evaluate multi-step agent tool selection accuracy'
            ],
            handsOnLab: 'Curate a 50-case ground-truth evaluation suite for an enterprise AI assistant.'
          },
          {
            id: 'sf-t12-2',
            title: 'Automated regression testing, TruLens and LLM-as-a-Judge',
            duration: 'Core Topic',
            summary: 'Automate pre-release regression suites using TruLens feedback functions and calibrated LLM-as-a-Judge evaluators.',
            keyTakeaways: [
              'Instrument RAG and agent apps with TruLens evaluations',
              'Design unbiased LLM-as-a-Judge scoring rubrics',
              'Block regressions automatically in CI/CD pipelines'
            ],
            handsOnLab: 'Run TruLens evaluation suites comparing prompt and retrieval versions.'
          },
          {
            id: 'sf-t12-3',
            title: 'Hallucination detection, response validation and prompt injection defenses',
            duration: 'Core Topic',
            summary: 'Enforce input/output guardrails against prompt injection, jailbreaks, unsupported claims, and policy violations.',
            keyTakeaways: [
              'Detect ungrounded claims before surfacing answers to users',
              'Implement prompt-injection and PII redaction filters',
              'Apply Cortex Guard and deterministic schema validators'
            ],
            handsOnLab: 'Implement prompt injection checks and groundedness guardrails in an agent pipeline.'
          },
          {
            id: 'sf-t12-4',
            title: 'Agent tracing, tool execution monitoring and sensitive data protection',
            duration: 'Core Topic',
            summary: 'Capture end-to-end execution traces across LLM calls, SQL queries, and MCP tools while protecting sensitive PII.',
            keyTakeaways: [
              'Inspect span-level latency and failure points across agent steps',
              'Audit every SQL query and tool call executed by an agent',
              'Mask sensitive PII in observability logs and telemetry'
            ],
            handsOnLab: 'Configure span tracing and PII-safe logging across an end-to-end agent workflow.'
          },
          {
            id: 'sf-t12-5',
            title: 'Token consumption, latency and cost optimization',
            duration: 'Core Topic',
            summary: 'Optimize model routing, prompt size, semantic caching, and context window budgets to minimize latency and credit burn.',
            keyTakeaways: [
              'Profile token usage across system prompts, RAG context, and tools',
              'Route simple tasks to lightweight models and complex ones to frontier LLMs',
              'Use caching and concise context pruning to cut latency and cost'
            ],
            handsOnLab: 'Benchmark and reduce agent token cost and p95 latency by 40%+.'
          },
          {
            id: 'sf-t12-6',
            title: 'Production-grade AI architecture and operational best practices',
            duration: 'Core Topic',
            summary: 'Synthesize governance, reliability, SLA monitoring, fallback strategies, and lifecycle operations for enterprise AI.',
            keyTakeaways: [
              'Design resilient fallback paths for model or tool outages',
              'Establish ongoing human review and feedback loops',
              'Present and defend production AI architectures confidently'
            ],
            handsOnLab: 'Conduct an end-to-end production readiness review of your Project 03 AI Agent.'
          }
        ]
      }
    ],
    projects: [
      {
        id: 'sf-proj-1',
        number: 'Project 01',
        title: 'Enterprise Data Engineering',
        description: 'Build an automated data platform with cloud ingestion, medallion architecture, incremental ETL, dimensional modeling, Customer 360, reconciliation, data quality controls and production deployment.',
        techStack: ['SQL', 'Python', 'AWS S3', 'Snowpipe', 'Streams', 'Tasks', 'Dynamic Tables', 'Snowpark'],
      },
      {
        id: 'sf-proj-2',
        number: 'Project 02',
        title: 'Predictive Analytics',
        description: 'Develop customer segmentation, churn prediction, sales forecasting and sentiment analysis capabilities. Train, evaluate and deploy ML models with automated inference, monitoring and business-facing insights.',
        techStack: ['Snowpark', 'Snowflake ML', 'Feature Store', 'Model Registry', 'Cortex AI', 'MLOps'],
      },
      {
        id: 'sf-proj-3',
        number: 'Project 03',
        title: 'AI Agent',
        description: 'Develop and deploy an enterprise AI assistant combining structured analytics, document retrieval, ML predictions and MCP tools. Implement secure agent workflows, evaluation, guardrails and observability.',
        techStack: ['Cortex Analyst', 'Semantic Views', 'Cortex Search', 'Cortex Agents', 'RAG', 'MCP', 'Streamlit', 'TruLens'],
      },
    ],
    programHighlights: [
      'Practical, implementation-focused training with three industry projects',
      'Enterprise architecture, system design and development-to-deployment workflows',
      'Production troubleshooting, performance optimization, governance and security',
      'Technical competencies aligned with the responsibilities of engineers with 4–5 years of experience',
      'Project-based technical interview preparation and architecture discussions',
    ],
    learningOutcomes: 'Participants will gain hands-on experience building reliable data pipelines, operationalizing ML models, developing governed AI agents and deploying integrated applications with evaluation, security and monitoring.',
  }
];

export const FAQS = [
  {
    question: 'How do I expand or shrink the course topics?',
    answer: 'Every module starts shrunk so you can scan the whole course quickly. Click any module to show its topics, click a topic to view the skills and hands-on lab, or use Expand All, Show All Labs, and Shrink All at the top.'
  },
  {
    question: 'How do the sessions and batches work?',
    answer: 'You can choose between Weekend Live Cohorts, Weekday Evening Fast-Track sessions, or Self-Paced learning with 1:1 mentor reviews and guided lab exercises.'
  },
  {
    question: 'What happens after I submit the enquiry form?',
    answer: 'Right after submitting, you receive a confirmation reference ID and summary of your selected course. An advisor can review your experience level and reach out with batch timings and next steps.'
  },
  {
    question: 'Can I compare all three courses before choosing?',
    answer: 'Yes. Switch between Data Analyst, Data Scientist, and Snowflake Data & AI Engineering at the top of the page, inspect their modules, compare them in the comparison table, or choose All 3 Specializations in the enquiry form.'
  },
  {
    question: 'Do the courses include practical projects?',
    answer: 'Yes. Every module includes hands-on labs, and the Snowflake Data & AI Engineering track features three full end-to-end industry projects covering Data Engineering, Predictive Analytics, and AI Agents.'
  }
];
