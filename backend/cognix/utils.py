from .models import Question


def extract_resume_text(resume_file) -> str:
    try:
        import pdfplumber
        with pdfplumber.open(resume_file) as pdf:
            return "\n".join(page.extract_text() or "" for page in pdf.pages).strip()
    except Exception:
        return ""


# ── Domain-specific question banks ──────────────────────────────────────────
QUESTION_BANK = {
    "Web Development": {
        "Easy": [
            ("What is the difference between HTML, CSS, and JavaScript?", "Technical"),
            ("Explain what a REST API is and how it works.", "Technical"),
            ("What is the DOM and how do you manipulate it?", "Technical"),
        ],
        "Medium": [
            ("Explain the concept of closures in JavaScript with an example.", "Technical"),
            ("How does React's virtual DOM improve performance?", "Technical"),
            ("Describe the difference between authentication and authorization.", "Technical"),
        ],
        "Hard": [
            ("Design a scalable URL shortener system. Walk through your architecture.", "Technical"),
            ("Explain how you would optimize a React app with 10,000 list items.", "Technical"),
            ("How would you implement real-time features using WebSockets in Node.js?", "Technical"),
        ],
    },
    "AI / ML": {
        "Easy": [
            ("What is the difference between supervised and unsupervised learning?", "Technical"),
            ("Explain overfitting and how you would prevent it.", "Technical"),
            ("What is a confusion matrix and what does it tell you?", "Technical"),
        ],
        "Medium": [
            ("Explain the backpropagation algorithm in neural networks.", "Technical"),
            ("How does a transformer model differ from an RNN?", "Technical"),
            ("Describe the bias-variance tradeoff with an example.", "Technical"),
        ],
        "Hard": [
            ("Design an end-to-end ML pipeline for a fraud detection system.", "Technical"),
            ("How would you handle class imbalance in a medical diagnosis dataset?", "Technical"),
            ("Explain attention mechanisms and why they replaced LSTMs for NLP tasks.", "Technical"),
        ],
    },
    "Data Structures & Algorithms": {
        "Easy": [
            ("What is the time complexity of binary search and why?", "Technical"),
            ("Explain the difference between a stack and a queue.", "Technical"),
            ("How does a hash table work? What is a collision?", "Technical"),
        ],
        "Medium": [
            ("Explain dynamic programming. Give an example problem.", "Technical"),
            ("How would you detect a cycle in a linked list?", "Technical"),
            ("What is the difference between BFS and DFS? When would you use each?", "Technical"),
        ],
        "Hard": [
            ("Design an LRU cache. What data structures would you use and why?", "Technical"),
            ("Explain Dijkstra's algorithm and its time complexity.", "Technical"),
            ("How would you find the median of a data stream in O(log n)?", "Technical"),
        ],
    },
    "Core Computer Science": {
        "Easy": [
            ("What is the difference between a process and a thread?", "Technical"),
            ("Explain what normalization is in databases.", "Technical"),
            ("What is the OSI model? Name its layers.", "Technical"),
        ],
        "Medium": [
            ("Explain deadlock. What are the four conditions for it to occur?", "Technical"),
            ("What is indexing in databases and how does it improve performance?", "Technical"),
            ("Describe the differences between TCP and UDP.", "Technical"),
        ],
        "Hard": [
            ("Design a distributed key-value store. How would you handle consistency?", "Technical"),
            ("Explain the CAP theorem and its implications for system design.", "Technical"),
            ("How does virtual memory work? Explain page replacement algorithms.", "Technical"),
        ],
    },
    "HR / Behavioral": {
        "Easy": [
            ("Tell me about yourself and your background.", "HR"),
            ("Why are you interested in this role?", "HR"),
            ("What are your greatest strengths?", "HR"),
        ],
        "Medium": [
            ("Describe a time you had to work under pressure. How did you handle it?", "HR"),
            ("Tell me about a conflict with a team member and how you resolved it.", "HR"),
            ("Give an example of a goal you set and how you achieved it.", "HR"),
        ],
        "Hard": [
            ("Describe a situation where you had to make a difficult decision with incomplete information.", "HR"),
            ("Tell me about a time you failed. What did you learn from it?", "HR"),
            ("How do you prioritize when you have multiple high-priority tasks?", "HR"),
        ],
    },
}

EXPECTED_ANSWERS = {
    "What is the difference between supervised and unsupervised learning?":
        "Supervised learning uses labeled data where the model learns a mapping from inputs to outputs (e.g., classification, regression). Unsupervised learning finds hidden patterns in unlabeled data (e.g., clustering, dimensionality reduction). Example: spam detection is supervised; customer segmentation is unsupervised.",
    "Explain overfitting and how you would prevent it.":
        "Overfitting occurs when a model memorizes training data and fails to generalize to new data. Prevention techniques include: regularization (L1/L2), dropout, early stopping, cross-validation, increasing training data, and simplifying the model architecture.",
    "What is a confusion matrix and what does it tell you?":
        "A confusion matrix shows TP, TN, FP, FN counts for a classifier. From it you derive precision (TP/TP+FP), recall (TP/TP+FN), F1-score, and accuracy. It's especially useful for imbalanced datasets where accuracy alone is misleading.",
    "Explain the backpropagation algorithm in neural networks.":
        "Backpropagation computes gradients of the loss function with respect to each weight using the chain rule, propagating error from output to input layers. The optimizer (e.g., Adam, SGD) then updates weights to minimize loss. It requires a differentiable activation function.",
    "How does a transformer model differ from an RNN?":
        "Transformers use self-attention to process all tokens in parallel, capturing long-range dependencies without sequential bottlenecks. RNNs process tokens sequentially, suffering from vanishing gradients over long sequences. Transformers scale better and dominate modern NLP (BERT, GPT).",
    "Describe the bias-variance tradeoff with an example.":
        "High bias (underfitting) means the model is too simple to capture patterns. High variance (overfitting) means it's too sensitive to training noise. A linear model on non-linear data has high bias; a deep tree on small data has high variance. The goal is to minimize total error = bias² + variance + irreducible noise.",
    "What is the difference between HTML, CSS, and JavaScript?":
        "HTML defines the structure and content of a webpage. CSS controls the visual presentation. JavaScript adds interactivity and dynamic behavior. They work together: HTML is the skeleton, CSS is the skin, JS is the muscles.",
    "Explain what a REST API is and how it works.":
        "REST is an architectural style for APIs using HTTP methods: GET (read), POST (create), PUT/PATCH (update), DELETE (remove). Resources are identified by URLs. Responses are typically JSON. REST is stateless — each request contains all needed information.",
    "What is the DOM and how do you manipulate it?":
        "The DOM (Document Object Model) is a tree representation of an HTML document. JavaScript manipulates it via getElementById, querySelector, createElement, appendChild, and event listeners. React uses a virtual DOM to batch updates efficiently.",
    "What is the time complexity of binary search and why?":
        "O(log n) because each comparison halves the search space. Starting with n elements, after k steps you have n/2^k elements. When n/2^k = 1, k = log₂(n). Requires a sorted array. Space complexity is O(1) iteratively.",
    "Explain the difference between a stack and a queue.":
        "Stack is LIFO (Last In First Out) — push/pop from the same end. Used for function call stacks, undo operations, DFS. Queue is FIFO (First In First Out) — enqueue at rear, dequeue from front. Used for BFS, task scheduling, print queues.",
    "How does a hash table work? What is a collision?":
        "A hash table maps keys to array indices using a hash function. A collision occurs when two keys hash to the same index. Resolved via chaining (linked list at each bucket) or open addressing. Average O(1) for insert/lookup.",
    "What is the difference between a process and a thread?":
        "A process is an independent program with its own memory space. A thread is a lightweight unit of execution within a process, sharing memory. Processes are isolated; threads share state. Use threads for I/O-bound tasks, processes for CPU-bound isolation.",
    "Explain what normalization is in databases.":
        "Normalization organizes tables to reduce redundancy and improve integrity. 1NF: atomic values. 2NF: no partial dependencies. 3NF: no transitive dependencies. BCNF: every determinant is a candidate key.",
    "Tell me about yourself and your background.":
        "Start with your current role and years of experience, mention 2-3 key technical skills relevant to the position, briefly describe a significant achievement with a measurable outcome, and close with why you're excited about this opportunity. Keep it to 90 seconds.",
    "Why are you interested in this role?":
        "Connect your specific skills to the role's requirements, mention something specific about the company (product, mission, tech stack), explain how this role advances your career goals, and show you've researched the team.",
    "What are your greatest strengths?":
        "Choose 2-3 strengths directly relevant to the role. For each: name the strength, give a specific example demonstrating it, and quantify the impact. Example: 'I reduced our API error rate by 40% by implementing structured logging.'",
    "Describe a time you had to work under pressure. How did you handle it?":
        "Use STAR format: Situation (tight deadline/crisis), Task (your responsibility), Action (specific steps: prioritized tasks, communicated blockers, delegated), Result (delivered on time, what you learned). Show composure and problem-solving.",
    "Tell me about a conflict with a team member and how you resolved it.":
        "Describe a real disagreement. Show you: listened to understand their perspective, found common ground, proposed a compromise or escalated appropriately, and maintained a professional relationship. End with the positive outcome.",
    "Give an example of a goal you set and how you achieved it.":
        "Use SMART goal structure: Specific goal, Measurable metric, Actions taken, Result achieved with numbers. Example: 'I reduced page load time by 55% in Q2 by implementing lazy loading and CDN caching, increasing user retention by 12%.'",
    "Describe a challenging technical problem you solved.":
        "Structure: what the problem was (with context), why it was hard, your systematic approach (research, hypothesis, testing), the solution implemented, and measurable outcome. Demonstrate debugging methodology.",
    "How do you handle working under pressure with tight deadlines?":
        "Describe your prioritization framework, how you communicate timeline risks early, how you break large tasks into milestones, and how you maintain quality under pressure. Give a specific example with outcome.",
    "Design an end-to-end ML pipeline for a fraud detection system.":
        "Cover: data ingestion (streaming vs batch), feature engineering (transaction velocity, user behavior), model selection (XGBoost for interpretability), handling class imbalance (SMOTE), real-time inference (<100ms), monitoring (data drift), and feedback loop for retraining.",
    "How would you handle class imbalance in a medical diagnosis dataset?":
        "Techniques: resampling (SMOTE oversampling, undersampling majority), cost-sensitive learning (class weights), threshold tuning (optimize for recall in medical context), ensemble methods (BalancedRandomForest), and evaluation metrics (AUC-ROC, F1, precision-recall curve).",
    "Explain attention mechanisms and why they replaced LSTMs for NLP tasks.":
        "Attention computes a weighted sum of all token representations, allowing the model to focus on relevant context regardless of distance. Self-attention in transformers processes all tokens in parallel. LSTMs suffer from vanishing gradients and sequential bottlenecks.",
    "What is the difference between classification and regression?":
        "Classification predicts a discrete category (e.g., spam/not spam). Regression predicts a continuous value (e.g., house price). Classification uses Logistic Regression, SVM — evaluated with accuracy/F1. Regression uses Linear Regression — evaluated with RMSE/MAE.",
    "What is cross-validation and why is it important?":
        "Cross-validation (k-fold) splits data into k subsets, trains on k-1 folds and tests on the remaining fold, repeating k times. It gives a reliable estimate of model performance on unseen data and helps with hyperparameter tuning.",
}

DEFAULT_EXPECTED = "A strong answer should: (1) directly address the question with a clear opening statement, (2) provide specific examples or evidence from your experience, (3) quantify impact where possible, and (4) conclude with what you learned or achieved. Use the STAR format for behavioral questions."

_ALIASES = {
    "Tell me about yourself and your AI/ML background.": "Tell me about yourself and your background.",
    "Tell me about yourself and your web development background.": "Tell me about yourself and your background.",
    "Tell me about yourself and your problem-solving background.": "Tell me about yourself and your background.",
    "Tell me about yourself and your CS background.": "Tell me about yourself and your background.",
    "Tell me about yourself and your professional background.": "Tell me about yourself and your background.",
    "Explain closures in JavaScript with a real example.": "What is the difference between HTML, CSS, and JavaScript?",
    "How does React's virtual DOM improve performance?": "What is the DOM and how do you manipulate it?",
    "Describe the bias-variance tradeoff with a real example.": "Describe the bias-variance tradeoff with an example.",
    "Explain the difference between a stack and a queue with examples.": "Explain the difference between a stack and a queue.",
    "What is the difference between an array and a linked list?": "Explain the difference between a stack and a queue.",
    "Describe a time you worked under pressure. How did you handle it?": "Describe a time you had to work under pressure. How did you handle it?",
    "Tell me about a conflict with a team member and how you resolved it.": "Tell me about a conflict with a team member and how you resolved it.",
    "Where do you see yourself in 5 years?": "Why are you interested in this role?",
    "What motivates you in your work?": "Why are you interested in this role?",
    "Describe an ML project you built end-to-end. What was your biggest challenge?": "Describe a challenging technical problem you solved.",
    "Describe a challenging web project you built. What problems did you face?": "Describe a challenging technical problem you solved.",
    "Tell me about a time your model failed in production. How did you fix it?": "Describe a challenging technical problem you solved.",
    "Tell me about a time you optimized a slow algorithm in production.": "Describe a challenging technical problem you solved.",
    "Tell me about a time you made a critical technical decision under pressure.": "Describe a challenging technical problem you solved.",
    "Describe a situation where you had to make a difficult decision with incomplete information.": "How do you handle working under pressure with tight deadlines?",
    "Tell me about a time you failed. What did you learn from it?": "Give an example of a goal you set and how you achieved it.",
    "How do you prioritize when you have multiple high-priority tasks with the same deadline?": "How do you handle working under pressure with tight deadlines?",
    "Design an end-to-end ML pipeline for a real-time fraud detection system.": "Design an end-to-end ML pipeline for a fraud detection system.",
    "How would you handle severe class imbalance in a medical diagnosis dataset?": "How would you handle class imbalance in a medical diagnosis dataset?",
    "Explain attention mechanisms and why they replaced LSTMs for NLP.": "Explain attention mechanisms and why they replaced LSTMs for NLP tasks.",
}
for _alias, _target in _ALIASES.items():
    if _alias not in EXPECTED_ANSWERS and _target in EXPECTED_ANSWERS:
        EXPECTED_ANSWERS[_alias] = EXPECTED_ANSWERS[_target]


def get_expected_answer(question_text: str, question_type: str, domain: str = "") -> str:
    if question_text in EXPECTED_ANSWERS:
        return EXPECTED_ANSWERS[question_text]
    q_words = set(question_text.lower().split())
    best_key, best_score = None, 0
    for key in EXPECTED_ANSWERS:
        k_words = set(key.lower().split())
        score = len(q_words & k_words) / max(len(q_words), len(k_words), 1)
        if score > best_score:
            best_score, best_key = score, key
    if best_score >= 0.45 and best_key:
        return EXPECTED_ANSWERS[best_key]
    if question_type == "Technical":
        return ("A strong technical answer should: (1) define the concept clearly, "
                "(2) explain the underlying mechanism, (3) give a concrete example from your project, "
                "(4) discuss trade-offs, and (5) relate to real-world impact. Aim for 60–90 seconds.")
    return DEFAULT_EXPECTED


DEFAULT_QUESTIONS = [
    ("Tell me about yourself and your professional background.", "HR"),
    ("Describe a challenging technical problem you solved.", "Technical"),
    ("How do you handle working under pressure with tight deadlines?", "HR"),
    ("Explain a complex technical concept you recently worked with.", "Technical"),
    ("Tell me about a time you had a conflict with a team member.", "HR"),
]


def get_or_create_questions(resume_text: str = "", domain: str = "",
                             skills: list = None, difficulty: str = "Medium") -> list:
    questions = []
    if domain and domain in QUESTION_BANK:
        diff = difficulty if difficulty in ["Easy", "Medium", "Hard"] else "Medium"
        bank = list(QUESTION_BANK[domain][diff])
        if skills:
            bank = _get_skill_questions(domain, skills, diff) + bank
        for text, qtype in bank[:5]:
            q, _ = Question.objects.get_or_create(
                text=text,
                defaults={"question_type": qtype, "source": f"{domain}-{diff}"}
            )
            questions.append(q)
    else:
        for text, qtype in DEFAULT_QUESTIONS:
            q, _ = Question.objects.get_or_create(text=text, question_type=qtype)
            questions.append(q)
    return questions[:5]


def _get_skill_questions(domain: str, skills: list, difficulty: str) -> list:
    return [q for skill in skills[:3] for q in [_skill_question(skill, difficulty)] if q]


def _skill_question(skill: str, difficulty: str) -> tuple:
    templates = {
        "Easy":   f"Can you explain what {skill} is and give a basic example of how it's used?",
        "Medium": f"Describe a real project where you used {skill}. What challenges did you face?",
        "Hard":   f"How would you architect a production-grade system using {skill}? Discuss trade-offs.",
    }
    text = templates.get(difficulty, templates["Medium"])
    qtype = "HR" if skill.lower() in ["communication", "leadership", "teamwork"] else "Technical"
    return (text, qtype)
