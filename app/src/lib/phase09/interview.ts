/**
 * NEXUS AI — Phase 09 AI Interview Preparation: pure domain logic.
 *
 * Curated demo question bank (11 topics x 3 difficulties x 3 questions,
 * each with model points), AI-output parsing, and a deterministic rubric
 * evaluator used as the fallback / scoring core. The API routes layer a
 * live-AI narrative (runAiFeature) on top when a provider is configured;
 * scores always come from this rubric and are labelled AI-assessed
 * estimates, never official marks. No code is executed anywhere in this
 * module — coding answers are assessed as text only.
 *
 * No Next.js / Supabase / server-env imports: safe for client components
 * (topics + types) and unit tests alike.
 */

export const INTERVIEW_TOPICS = [
  "Python",
  "Java",
  "SQL",
  "DBMS",
  "Operating Systems",
  "Computer Networks",
  "Data Structures",
  "Machine Learning",
  "Deep Learning",
  "Generative AI",
  "HR",
] as const;
export type InterviewTopic = (typeof INTERVIEW_TOPICS)[number];

export const INTERVIEW_DIFFICULTIES = ["easy", "medium", "hard"] as const;
export type InterviewDifficulty = (typeof INTERVIEW_DIFFICULTIES)[number];

export const INTERVIEW_MODES = ["practice", "mock", "coding"] as const;
export type InterviewMode = (typeof INTERVIEW_MODES)[number];

/** DB difficulty -> AI-engine difficulty vocabulary. */
export const AI_DIFFICULTY: Record<
  InterviewDifficulty,
  "beginner" | "intermediate" | "advanced"
> = { easy: "beginner", medium: "intermediate", hard: "advanced" };

export const SCORE_LABEL = "AI-assessed estimate — not an official score";
export const MAX_ANSWER_CHARS = 6000;
export const MAX_QUESTIONS_PER_SESSION = 10;

export interface BankQuestion {
  question: string;
  modelPoints: string[];
}

const q = (question: string, modelPoints: string[]): BankQuestion => ({
  question,
  modelPoints,
});

/** Curated bank: >= 3 questions per topic per difficulty, with model points. */
export const QUESTION_BANK: Record<
  InterviewTopic,
  Record<InterviewDifficulty, BankQuestion[]>
> = {
  Python: {
    easy: [
      q("What is the difference between a list and a tuple in Python, and when would you choose each?", [
        "Lists are mutable, tuples are immutable",
        "Tuples suit fixed records / dict keys; lists suit changing collections",
        "Mention memory / iteration trade-off briefly",
      ]),
      q("Explain the difference between == and is in Python with an example.", [
        "== compares values, is compares object identity",
        "Small-int / string interning can make is misleading",
        "Use is only for None / singletons",
      ]),
      q("How do you safely read a value from a dictionary that may not contain the key?", [
        "dict.get(key, default) avoids KeyError",
        "Contrast with dict[key] raising KeyError",
        "Mention setdefault / defaultdict for building structures",
      ]),
    ],
    medium: [
      q("Why is a mutable default argument (def f(x=[])) a bug in Python, and how do you fix it?", [
        "Default is created once at function definition and shared across calls",
        "State leaks between calls, surprising accumulation",
        "Fix: default None, create a fresh list inside",
      ]),
      q("When would you use a generator instead of building a list, and what do you give up?", [
        "Lazy evaluation: constant memory for large / infinite streams",
        "Single-pass only; no indexing or len()",
        "Example: reading a large file line by line",
      ]),
      q("Explain how a decorator works in Python and give a practical use case.", [
        "A function taking a function and returning a wrapped function",
        "functools.wraps preserves name/docstring",
        "Use cases: timing, logging, auth, caching",
      ]),
    ],
    hard: [
      q("How does the GIL affect Python concurrency, and when do you choose threads, processes or asyncio?", [
        "GIL allows one thread executing bytecode at a time",
        "Threads/asyncio suit I/O-bound work; processes suit CPU-bound work",
        "Mention multiprocessing overhead and data-sharing cost",
      ]),
      q("Explain shallow copy vs deep copy with a nested structure, and where each fails.", [
        "Shallow copy shares nested objects; mutation leaks",
        "Deep copy recursively copies, slower and may break shared identity",
        "copy.copy vs copy.deepcopy; mention __deepcopy__ / cycles",
      ]),
      q("A Python script processing a large CSV is too slow. How do you find and fix the bottleneck?", [
        "Profile first (cProfile / timing), never guess",
        "Stream rows instead of loading all; use csv module / generators",
        "Vectorise or batch work; consider PyPy / native libraries if needed",
      ]),
    ],
  },
  Java: {
    easy: [
      q("Explain the roles of the JDK, JRE and JVM.", [
        "JDK: development tools + compiler; JRE: runtime libraries",
        "JVM executes bytecode, platform independence",
        "Write once, run anywhere via bytecode",
      ]),
      q("Why should you compare strings with equals() instead of == in Java?", [
        "== compares references, equals compares content",
        "String pool makes == sometimes appear to work",
        "Null-safe comparison: constant.equals(variable) / Objects.equals",
      ]),
      q("What is the difference between an abstract class and an interface in Java?", [
        "Abstract class: shared state + partial implementation, single inheritance",
        "Interface: contract, multiple implementation, default methods since Java 8",
        "Choose by is-a relationship vs capability",
      ]),
    ],
    medium: [
      q("How does HashMap work internally, and why must hashCode and equals be consistent?", [
        "Hash -> bucket index; collisions via chaining / treeification",
        "Equal objects must have equal hash codes or lookup fails",
        "Load factor triggers resizing/rehashing",
      ]),
      q("Checked vs unchecked exceptions: which do you throw from a library API, and why?", [
        "Checked must be declared/caught; unchecked signal programming errors",
        "Checked suits recoverable conditions the caller can handle",
        "Wrap low-level exceptions with context; never swallow silently",
      ]),
      q("ArrayList vs LinkedList: compare operations and say which you use by default.", [
        "ArrayList: O(1) index access, O(n) middle insert",
        "LinkedList: O(1) insert at known node, O(n) access, more memory",
        "ArrayList wins in most real workloads (cache locality)",
      ]),
    ],
    hard: [
      q("Your Java service throws OutOfMemoryError in production. How do you diagnose and fix it?", [
        "Heap dump + analysis (dominator tree, retained size)",
        "Distinguish leak vs undersized heap vs GC pressure",
        "Fix retention (caches, listeners), then tune heap/GC with evidence",
      ]),
      q("Explain volatile, synchronized and ReentrantLock — when is each the right tool?", [
        "volatile: visibility, no atomicity for compound actions",
        "synchronized: mutual exclusion + visibility, simple and safe",
        "Locks add tryLock, fairness, conditions at complexity cost",
      ]),
      q("Design a thread-safe in-memory cache with a size limit in Java.", [
        "ConcurrentHashMap for concurrent access",
        "Eviction policy (LRU) and its synchronisation cost",
        "TTL / stampede protection and metrics",
      ]),
    ],
  },
  SQL: {
    easy: [
      q("What is the difference between WHERE and HAVING in SQL?", [
        "WHERE filters rows before grouping",
        "HAVING filters groups after aggregation",
        "Aggregates cannot appear in WHERE",
      ]),
      q("Explain INNER JOIN vs LEFT JOIN with a small example.", [
        "INNER keeps only matching rows from both tables",
        "LEFT keeps all left rows, NULLs where no match",
        "Example: students with and without enrolments",
      ]),
      q("What are primary keys and foreign keys, and what do they guarantee?", [
        "Primary key uniquely identifies a row, never NULL",
        "Foreign key references another table, enforcing referential integrity",
        "Prevents orphan rows; ON DELETE behaviour matters",
      ]),
    ],
    medium: [
      q("How does an index speed up reads, and what does it cost?", [
        "B-tree lookup instead of full table scan",
        "Costs storage and slows INSERT/UPDATE/DELETE",
        "Composite index column order follows query patterns",
      ]),
      q("How would you find the second-highest salary in an employees table, handling ties?", [
        "Subquery / DENSE_RANK window function",
        "Ties: decide whether second distinct value or second row",
        "NULL result when no second salary exists",
      ]),
      q("DELETE vs TRUNCATE vs DROP — what does each do and when is each safe?", [
        "DELETE: row-by-row, WHERE-able, transactional, fires triggers",
        "TRUNCATE: empties table fast, minimal logging, keeps structure",
        "DROP removes the table itself; both are hard to undo",
      ]),
    ],
    hard: [
      q("A query that was fast is now slow on a growing table. How do you diagnose it?", [
        "EXPLAIN / EXPLAIN ANALYZE: scan type, rows, cost",
        "Check statistics, index usage, join order, N+1 patterns",
        "Fix with index / rewrite / pagination, then re-measure",
      ]),
      q("When do you deliberately denormalise a schema, and what risks do you accept?", [
        "Read-heavy workloads where joins dominate latency",
        "Risks: update anomalies, duplicated truth, consistency work",
        "Mitigate with triggers / jobs / single write path",
      ]),
      q("Use window functions to remove duplicate rows keeping the latest per user. Explain your approach.", [
        "ROW_NUMBER() OVER (PARTITION BY user ORDER BY created_at DESC)",
        "Filter rn = 1 in a subquery/CTE",
        "Why GROUP BY alone loses the full row",
      ]),
    ],
  },
  DBMS: {
    easy: [
      q("Why use a DBMS instead of storing data in files?", [
        "Concurrency control, transactions, security, integrity constraints",
        "Query language and indexing instead of hand-rolled scans",
        "Reduced redundancy and inconsistency",
      ]),
      q("Explain the ACID properties of a transaction with an example.", [
        "Atomicity, Consistency, Isolation, Durability defined",
        "Bank transfer example for atomicity/durability",
        "Failure mid-transaction rolls back cleanly",
      ]),
      q("Super key, candidate key and primary key — how do they relate?", [
        "Super key uniquely identifies rows, may have extra attributes",
        "Candidate key is a minimal super key",
        "Primary key is the chosen candidate key",
      ]),
    ],
    medium: [
      q("Walk through 1NF, 2NF and 3NF and the anomalies each removes.", [
        "1NF atomic values; 2NF no partial dependency; 3NF no transitive dependency",
        "Insert / update / delete anomalies as motivation",
        "Normalisation trades join cost for integrity",
      ]),
      q("What anomalies can occur at READ COMMITTED isolation, and when do you raise the level?", [
        "Non-repeatable reads and phantom reads still possible",
        "Dirty reads prevented at READ COMMITTED",
        "Serializable for correctness-critical money/inventory flows, at throughput cost",
      ]),
      q("Why do databases use B+ trees for indexes instead of binary search trees or hash tables?", [
        "High fan-out: few disk reads per lookup",
        "Leaf linked list supports range scans in order",
        "Hash indexes only help equality, not ranges/ordering",
      ]),
    ],
    hard: [
      q("How do deadlocks happen in a DBMS, and how are they detected and prevented?", [
        "Circular wait on locks held by concurrent transactions",
        "Detection via wait-for graph; victim rollback",
        "Prevention: consistent lock ordering, timeouts, shorter transactions",
      ]),
      q("Sharding vs replication: what problem does each solve, and what consistency do you give up?", [
        "Replication: read scale + availability; sharding: write/storage scale",
        "Replica lag -> stale reads; cross-shard joins/transactions are hard",
        "Choose shard key for even load and locality",
      ]),
      q("Design the schema for an e-commerce orders system that must scale and never lose an order.", [
        "Orders, order_items, payments with FKs and status history",
        "Idempotency keys for payment retries",
        "Indexes on user/status/date; archive strategy for old orders",
      ]),
    ],
  },
  "Operating Systems": {
    easy: [
      q("What is the difference between a process and a thread?", [
        "Process: own address space; threads share memory of the process",
        "Threads cheaper to create/switch, but one crash can kill all",
        "Communication: IPC vs shared memory",
      ]),
      q("State the four conditions required for deadlock.", [
        "Mutual exclusion, hold and wait, no preemption, circular wait",
        "All four must hold simultaneously",
        "Breaking any one prevents deadlock",
      ]),
      q("What is virtual memory, and what happens on a page fault?", [
        "Each process sees a large private address space mapped to frames",
        "Page fault: OS loads the page from disk, updates page table",
        "Enables isolation and running programs larger than RAM",
      ]),
    ],
    medium: [
      q("Compare FCFS, SJF and Round Robin scheduling — where does each fail?", [
        "FCFS: convoy effect; SJF: starvation, needs burst prediction",
        "Round Robin: fair, quantum size trades latency vs overhead",
        "Real OSes blend priorities with aging",
      ]),
      q("Mutex vs semaphore: what does each guarantee, and when do you pick which?", [
        "Mutex: ownership, one holder, unlock by owner",
        "Semaphore: counting permits, signalling between threads",
        "Producer-consumer needs semaphores/condition variables",
      ]),
      q("Explain Belady's anomaly and which page-replacement algorithms avoid it.", [
        "More frames can increase faults under FIFO",
        "Stack algorithms (LRU, OPT) avoid the anomaly",
        "LRU approximates OPT using recency",
      ]),
    ],
    hard: [
      q("A server shows high CPU but low throughput. How do you investigate at OS level?", [
        "top/perf: user vs system vs iowait time",
        "Context-switch and interrupt rates; lock contention",
        "Thrashing check: page fault rate and memory pressure",
      ]),
      q("What exactly happens during a context switch, and why is it expensive?", [
        "Save/restore registers, PC, stack pointer; switch page tables",
        "Cache/TLB cold after switch hurts locality",
        "Threads of same process cheaper than process switch",
      ]),
      q("How does file-system journaling protect against crashes, and what does it not guarantee?", [
        "Write intent to journal before applying metadata changes",
        "Replay/rollback on recovery restores consistency",
        "Does not guarantee user data durability without fsync",
      ]),
    ],
  },
  "Computer Networks": {
    easy: [
      q("Walk through the OSI or TCP/IP layers using sending an email as the example.", [
        "Application -> transport -> network -> link responsibilities",
        "Encapsulation: headers added at each layer",
        "Routers work at network layer, switches at link layer",
      ]),
      q("TCP vs UDP: differences and one use case each.", [
        "TCP reliable, ordered, connection-oriented; UDP lightweight, no guarantees",
        "TCP: web/files; UDP: live streaming, DNS, games",
        "Head-of-line blocking trade-off",
      ]),
      q("How does DNS resolve a domain name to an IP address?", [
        "Cache -> recursive resolver -> root -> TLD -> authoritative",
        "A/AAAA records; TTL controls caching",
        "UDP normally, TCP for large responses",
      ]),
    ],
    medium: [
      q("Explain the TCP three-way handshake and how TCP ensures reliable delivery.", [
        "SYN, SYN-ACK, ACK establishes sequence numbers",
        "ACKs, retransmission timers, checksums, ordering",
        "Flow control via receive window",
      ]),
      q("What does HTTPS add over HTTP, and how does the TLS handshake establish trust?", [
        "Encryption, integrity, server authentication via certificates",
        "Certificate chain validated against trusted CAs",
        "Asymmetric handshake negotiates symmetric session keys",
      ]),
      q("Given 192.168.1.0/26, how many usable hosts are there and why?", [
        "/26 leaves 6 host bits -> 64 addresses",
        "Minus network and broadcast -> 62 usable",
        "Subnetting trades hosts per network for more networks",
      ]),
    ],
    hard: [
      q("What happens, step by step, when you type a URL and press Enter?", [
        "DNS, TCP/TLS connection, HTTP request, server processing",
        "Response parsing, rendering, sub-resource fetches",
        "Caching at browser/CDN layers short-circuits steps",
      ]),
      q("How does TCP congestion control (slow start, AIMD) react to packet loss?", [
        "Exponential growth until ssthresh, then linear",
        "Loss halves window (multiplicative decrease)",
        "Distinguish timeout vs duplicate ACKs (fast retransmit)",
      ]),
      q("How would you reduce latency for users on another continent? Discuss CDN and load balancing.", [
        "CDN caches static content near users; anycast routing",
        "Load balancer health checks and least-connections routing",
        "Dynamic content: edge compute, connection reuse, HTTP/2-3",
      ]),
    ],
  },
  "Data Structures": {
    easy: [
      q("Array vs linked list: compare access, insertion and memory.", [
        "Array O(1) index, O(n) middle insert, contiguous memory",
        "Linked list O(n) access, O(1) insert at known node, pointer overhead",
        "Cache locality favours arrays in practice",
      ]),
      q("Give two real applications each for a stack and a queue.", [
        "Stack: undo, expression evaluation, call stack, DFS",
        "Queue: task scheduling, BFS, print spooling",
        "LIFO vs FIFO stated clearly",
      ]),
      q("When does binary search apply, what is its complexity, and what breaks it?", [
        "Requires sorted data with random access",
        "O(log n) comparisons; overflow-safe mid calculation",
        "Unsorted input or linked list breaks the guarantee",
      ]),
    ],
    medium: [
      q("How do hash tables handle collisions, and what role does load factor play?", [
        "Chaining vs open addressing (probing)",
        "Load factor threshold triggers resize + rehash",
        "Good hash function spreads keys uniformly",
      ]),
      q("BFS vs DFS: memory, completeness and typical use cases.", [
        "BFS queue, finds shortest path in unweighted graphs, more memory",
        "DFS stack/recursion, suits backtracking and cycle detection",
        "Visited set prevents infinite loops in graphs",
      ]),
      q("How do you find the top-k largest elements from a large stream efficiently?", [
        "Min-heap of size k: O(n log k) time, O(k) memory",
        "Compare with sorting O(n log n) and quickselect",
        "Heap root is the current k-th largest threshold",
      ]),
    ],
    hard: [
      q("Design an LRU cache with O(1) get and put. Which structures combine and why?", [
        "Hash map for O(1) lookup + doubly linked list for recency order",
        "Move-to-front on access; evict from tail",
        "Thread-safety and capacity edge cases",
      ]),
      q("Autocomplete: trie vs hash map of prefixes — compare memory and query behaviour.", [
        "Trie shares prefixes, supports prefix enumeration naturally",
        "Hash map exact/prefix keys but duplicates storage",
        "Ranking suggestions needs extra frequency data either way",
      ]),
      q("Why does Dijkstra fail with negative edge weights, and what do you use instead?", [
        "Greedy finalisation assumes non-negative edges",
        "Bellman-Ford O(VE) handles negatives, detects negative cycles",
        "DAG shortest path via topological order is faster when applicable",
      ]),
    ],
  },
  "Machine Learning": {
    easy: [
      q("Supervised vs unsupervised learning: definitions and two examples each.", [
        "Labelled data vs finding structure without labels",
        "Classification/regression vs clustering/dimensionality reduction",
        "Evaluation differs: metrics vs interpretability",
      ]),
      q("What is overfitting, how do you detect it, and how do you reduce it?", [
        "Memorises training data, fails to generalise",
        "Gap between train and validation performance",
        "More data, regularisation, simpler model, cross-validation",
      ]),
      q("Why split data into train, validation and test sets? What is data leakage?", [
        "Validation tunes choices; test gives one honest final estimate",
        "Leakage: future/target information sneaks into features",
        "Fit preprocessing (scalers) on train only",
      ]),
    ],
    medium: [
      q("Explain the bias-variance trade-off with model complexity.", [
        "High bias underfits; high variance overfits",
        "Total error minimised at intermediate complexity",
        "Ensembles/regularisation shift the balance",
      ]),
      q("For a rare-disease classifier, why is accuracy misleading? Precision vs recall?", [
        "Predicting all-negative scores high accuracy, zero usefulness",
        "Precision: of flagged, how many truly positive; recall: of positives, how many caught",
        "Threshold choice follows cost of false negatives vs positives",
      ]),
      q("Which algorithms need feature scaling and which do not? Why?", [
        "Distance/gradient methods (kNN, SVM, linear/logistic, NN) need scaling",
        "Tree-based models split on thresholds, scale-invariant",
        "Standardisation vs normalisation choice",
      ]),
    ],
    hard: [
      q("A deployed model's accuracy drops over months. How do you diagnose and respond?", [
        "Check data drift / concept drift and pipeline breakage first",
        "Monitor feature distributions and delayed labels",
        "Retraining cadence, shadow evaluation, rollback plan",
      ]),
      q("Design evaluation for an imbalanced fraud model where false alarms annoy users but missed fraud costs money.", [
        "PR-AUC over ROC-AUC for rare positives",
        "Cost-sensitive threshold from business costs",
        "Precision at fixed recall / alert budget as operating metric",
      ]),
      q("Design a churn-prediction system end to end: data, features, model, evaluation, serving.", [
        "Define label window carefully to avoid leakage",
        "Behavioural features as of prediction time only",
        "Offline metrics plus online A/B impact on retention actions",
      ]),
    ],
  },
  "Deep Learning": {
    easy: [
      q("Why do neural networks need non-linear activation functions?", [
        "Stacked linear layers collapse into one linear map",
        "Non-linearity lets networks model complex boundaries",
        "ReLU/sigmoid/tanh examples and saturation",
      ]),
      q("Explain epoch, batch size and learning rate in training.", [
        "Epoch = full pass; batch = samples per gradient step",
        "Learning rate scales step size; too high diverges, too low crawls",
        "Batch size trades gradient noise vs speed/memory",
      ]),
      q("Why are CNNs effective for images compared with plain MLPs?", [
        "Local receptive fields and weight sharing exploit spatial structure",
        "Pooling gives translation robustness",
        "Far fewer parameters than fully connected on pixels",
      ]),
    ],
    medium: [
      q("What causes vanishing gradients, and how do residual connections and batch norm help?", [
        "Repeated small derivatives shrink gradients in deep nets",
        "Skip connections give gradients a direct path",
        "Batch norm stabilises activation distributions",
      ]),
      q("Compare dropout and weight decay as regularisers.", [
        "Dropout randomly zeroes units, ensemble-like effect",
        "Weight decay penalises large weights (L2)",
        "Both reduce co-adaptation/overfitting; tune strength on validation",
      ]),
      q("RNN vs LSTM vs Transformer for sequences: key differences.", [
        "RNN sequential state, vanishing gradients on long ranges",
        "LSTM gates preserve long-term memory",
        "Transformer self-attention: parallel, long-range, positional encoding",
      ]),
    ],
    hard: [
      q("Training loss becomes NaN. Walk through your debugging checklist.", [
        "Learning rate too high, exploding gradients -> clipping",
        "Bad data: NaNs, unscaled inputs, label errors",
        "Log loss/gradients per layer; mixed-precision overflow",
      ]),
      q("You have 2,000 labelled images and a pretrained model. Describe your fine-tuning strategy.", [
        "Freeze backbone, train head first, then unfreeze top blocks",
        "Lower LR for pretrained layers; augmentation + validation split",
        "Watch overfitting; early stopping on validation",
      ]),
      q("A model is too slow for real-time inference. Options to cut latency and their accuracy costs?", [
        "Quantisation (INT8), pruning, distillation to smaller model",
        "Batching, caching, hardware acceleration, ONNX/TensorRT",
        "Measure p95 latency; validate accuracy after each optimisation",
      ]),
    ],
  },
  "Generative AI": {
    easy: [
      q("What are tokens and a context window in an LLM, and why do they matter?", [
        "Text split into sub-word tokens; model sees tokens, not characters",
        "Context window caps input+output the model can attend to",
        "Affects cost, latency and what fits in a prompt",
      ]),
      q("What is few-shot prompting, and when does it beat zero-shot?", [
        "Include input-output examples in the prompt",
        "Teaches format/style without training",
        "Costs context; examples must match the task distribution",
      ]),
      q("What is hallucination, and name three ways to reduce it in a product.", [
        "Fluent but false/unsupported generation",
        "Grounding with retrieved sources + citations",
        "Constrain scope, lower temperature, verify/validate outputs",
      ]),
    ],
    medium: [
      q("Walk through a RAG pipeline from documents to answer.", [
        "Chunk, embed, store in vector index",
        "Retrieve top-k relevant chunks for the query",
        "Prompt the LLM with chunks; cite sources; evaluate retrieval",
      ]),
      q("Prompting vs RAG vs fine-tuning: how do you choose?", [
        "Prompting for behaviour/format; RAG for fresh/private knowledge",
        "Fine-tuning for style/skill baked in, costliest to maintain",
        "Start simplest; measure before escalating",
      ]),
      q("Explain temperature and top-p, and settings for factual vs creative tasks.", [
        "Temperature scales randomness of token sampling",
        "Top-p limits sampling to cumulative-probability nucleus",
        "Low for factual/code, higher for brainstorming",
      ]),
    ],
    hard: [
      q("How do you evaluate a RAG system beyond eyeballing answers?", [
        "Retrieval metrics: recall@k, MRR against labelled queries",
        "Answer faithfulness/groundedness and relevance scoring",
        "Golden dataset + regression tests on every change",
      ]),
      q("Threats: prompt injection and data leakage in an LLM app. Mitigations?", [
        "Treat retrieved/user text as untrusted; separate instructions from data",
        "Least-privilege tools, output validation, PII filtering",
        "Never put secrets in prompts; audit logs",
      ]),
      q("Design an enterprise support chatbot: scale, cost and latency considerations.", [
        "Cache common answers; route simple queries to smaller models",
        "Streaming responses; token budgets per request",
        "Fallback to human handoff; monitoring quality + spend",
      ]),
    ],
  },
  HR: {
    easy: [
      q("Tell me about yourself — structure a 90-second answer for a fresher role.", [
        "Present: degree/skills; past: one proof project; future: why this role",
        "Keep it relevant to the job, end with a forward hook",
        "Practised but natural, not memorised word-for-word",
      ]),
      q("What is a genuine strength and a genuine weakness of yours?", [
        "Strength backed by a concrete example",
        "Weakness real but not fatal for the role, with improvement action",
        "Avoid clichés like 'perfectionist' without evidence",
      ]),
      q("Why do you want this company and this role specifically?", [
        "Specific product/team/mission detail showing research",
        "Connect your skills and goals to the role's work",
        "Avoid generic praise that fits any company",
      ]),
    ],
    medium: [
      q("Describe a conflict within your team and how you handled it (use STAR).", [
        "Situation and Task stated briefly and fairly",
        "Your Action: listened, data, compromise — not blame",
        "Result and what you learned about collaboration",
      ]),
      q("Tell me about a failure or mistake. What did you learn?", [
        "Own the mistake without excuses",
        "Concrete fix and process change afterwards",
        "Evidence the lesson stuck in later work",
      ]),
      q("Walk me through your best project: your exact contribution and the hardest problem.", [
        "Separate your work from the team's honestly",
        "Hardest problem: options considered and why you chose yours",
        "Measurable result or honest limitation",
      ]),
    ],
    hard: [
      q("Your manager sets a deadline you believe is impossible. What do you do?", [
        "Clarify scope/priority; show estimate with evidence",
        "Propose phased delivery or scope cuts, not silent overtime",
        "Commit to the agreed plan and flag risks early",
      ]),
      q("You are pressured to ship something you know is incorrect or unsafe. How do you respond?", [
        "Raise concern with facts and impact, in writing if needed",
        "Offer a safe alternative / partial release",
        "Escalate through proper channels; do not falsify results",
      ]),
      q("Why should we hire you over other candidates, and where do you see yourself in five years?", [
        "Differentiator tied to this role's needs, with proof",
        "Five-year direction aligned with growth this role offers",
        "Confident without disparaging others",
      ]),
    ],
  },
};

export function isInterviewTopic(value: unknown): value is InterviewTopic {
  return (
    typeof value === "string" &&
    (INTERVIEW_TOPICS as readonly string[]).includes(value)
  );
}

/** Find a bank question by exact text (used to recover model points). */
export function findBankQuestion(
  topic: string | null,
  questionText: string,
): BankQuestion | null {
  const topics = isInterviewTopic(topic) ? [topic] : [...INTERVIEW_TOPICS];
  for (const t of topics) {
    for (const difficulty of INTERVIEW_DIFFICULTIES) {
      const hit = QUESTION_BANK[t][difficulty].find(
        (item) => item.question === questionText,
      );
      if (hit) return hit;
    }
  }
  return null;
}

function shuffle<T>(items: T[], random: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    const tmp = copy[i] as T;
    copy[i] = copy[j] as T;
    copy[j] = tmp;
  }
  return copy;
}

/**
 * Pick `count` bank questions: chosen difficulty first (shuffled), then
 * adjacent difficulties of the same topic if more are needed.
 */
export function pickBankQuestions(
  topic: InterviewTopic,
  difficulty: InterviewDifficulty,
  count: number,
  random: () => number = Math.random,
): BankQuestion[] {
  const wanted = Math.min(Math.max(count, 1), MAX_QUESTIONS_PER_SESSION);
  const order: InterviewDifficulty[] =
    difficulty === "medium"
      ? ["medium", "easy", "hard"]
      : difficulty === "easy"
        ? ["easy", "medium", "hard"]
        : ["hard", "medium", "easy"];
  const pool = order.flatMap((level) =>
    shuffle(QUESTION_BANK[topic][level], random),
  );
  return pool.slice(0, wanted);
}

/**
 * Parse live-AI question output into clean question lines. Numbered /
 * bulleted lines win; headings, labels and advice sections are dropped.
 * Returns [] when nothing usable is found (caller falls back to bank).
 */
export function parseAiQuestions(content: string, count: number): string[] {
  const wanted = Math.min(Math.max(count, 1), MAX_QUESTIONS_PER_SESSION);
  const lines = content
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  const cleaned: string[] = [];
  let inAdviceSection = false;
  for (const raw of lines) {
    if (/^#{1,6}\s/.test(raw)) {
      inAdviceSection = /how to|tips|advice|practi[cs]e/i.test(raw);
      continue;
    }
    if (inAdviceSection) continue;
    const line = raw
      .replace(/^\d+[.)]\s*/, "")
      .replace(/^[-*•]\s*/, "")
      .replace(/\*\*/g, "")
      .trim();
    if (line.length < 15 || line.length > 500) continue;
    if (/^(demo|note|practice questions|questions?[:.]?$)/i.test(line)) continue;
    if (!/[?.]$/.test(line) && !/^(explain|describe|design|compare|walk|tell|how|what|why|when|given)/i.test(line))
      continue;
    if (!cleaned.includes(line)) cleaned.push(line);
    if (cleaned.length >= wanted) break;
  }
  return cleaned;
}

/* ------------------------------------------------------------------ */
/* Rubric evaluation (deterministic fallback / scoring core)           */
/* ------------------------------------------------------------------ */

export type RubricCriterion =
  | "correctness"
  | "depth"
  | "examples"
  | "communication";

export const RUBRIC_CRITERIA: { key: RubricCriterion; label: string; weight: number }[] = [
  { key: "correctness", label: "Correctness", weight: 0.35 },
  { key: "depth", label: "Depth", weight: 0.25 },
  { key: "examples", label: "Examples & evidence", weight: 0.2 },
  { key: "communication", label: "Communication", weight: 0.2 },
];

export interface CriterionScore {
  score: number; // 0-100
  explanation: string;
}

export interface InterviewFeedback {
  criteria: Record<RubricCriterion, CriterionScore>;
  overallScore: number; // 0-100, weighted
  strengths: string[];
  improvements: string[];
  modelPoints: string[];
  narrative: string;
  narrativeSource: "ai" | "deterministic";
  demo: boolean;
  label: string;
  evaluatedAt: string;
}

const STOPWORDS = new Set(
  "the a an and or of to in is are was were be been with for on at by from as it its this that these those you your yours we our they their he she his her not no yes if then than so such into over under between within without about after before when where which who whom what why how can could should would may might must do does did done have has had having use used using uses one two first second also more most other some any each per via".split(
    " ",
  ),
);

function keywordsOf(text: string): string[] {
  return Array.from(
    new Set(
      text
        .toLowerCase()
        .replace(/[^a-z0-9+#./\s-]/g, " ")
        .split(/[\s/-]+/)
        .filter((word) => word.length > 3 && !STOPWORDS.has(word)),
    ),
  );
}

/** Loose stem match: keyword counts as covered if a word shares its prefix. */
function covered(keyword: string, answerWords: string[]): boolean {
  const stem = keyword.slice(0, Math.max(4, keyword.length - 2));
  return answerWords.some((word) => word.startsWith(stem));
}

const clamp100 = (value: number) =>
  Math.round(Math.min(100, Math.max(0, value)) * 10) / 10;

export interface RubricResult {
  criteria: Record<RubricCriterion, CriterionScore>;
  overallScore: number;
  strengths: string[];
  improvements: string[];
  modelPoints: string[];
  wordCount: number;
  keywordCoverage: number; // 0-1
}

/**
 * Deterministic rubric: correctness from model-point keyword coverage,
 * depth from length + reasoning markers, examples from concrete-evidence
 * markers, communication from structure/readability heuristics.
 */
export function evaluateAnswerRubric(args: {
  topic: string | null;
  question: string;
  answer: string;
  modelPoints?: string[];
}): RubricResult {
  const answer = args.answer.trim();
  const modelPoints =
    args.modelPoints ??
    findBankQuestion(args.topic, args.question)?.modelPoints ?? [
      `State the core concept of ${args.topic ?? "the topic"} precisely, in your own words`,
      "Give one concrete example from a project, class or practice",
      "Mention a trade-off, limitation or edge case",
      "Connect the answer to the target role's day-to-day work",
    ];

  const words = answer ? answer.split(/\s+/) : [];
  const wordCount = words.length;
  const answerWords = keywordsOf(answer);
  const pointKeywords = Array.from(
    new Set(modelPoints.flatMap((point) => keywordsOf(point))),
  );
  const hits = pointKeywords.filter((keyword) => covered(keyword, answerWords));
  const coverage = pointKeywords.length ? hits.length / pointKeywords.length : 0;

  const lower = answer.toLowerCase();
  const dontKnow = /\b(i (don'?t|do not) know|no idea|not sure|skip)\b/.test(lower) && wordCount < 40;
  const reasoningMarkers = (
    lower.match(
      /\b(because|however|therefore|trade-?off|whereas|instead|edge case|complexity|for example|in contrast|on the other hand|as a result)\b/g,
    ) ?? []
  ).length;
  const exampleMarkers = (
    lower.match(
      /\b(example|project|built|implemented|when i|internship|hackathon|in my|we used|i used|scenario|suppose)\b/g,
    ) ?? []
  ).length;
  const hasNumbers = /\d/.test(answer);
  const signposts = (
    lower.match(/\b(first|second|then|next|finally|in summary|overall|learned)\b/g) ?? []
  ).length;
  const sentences = answer.split(/[.!?]+/).map((s) => s.trim()).filter(Boolean);
  const avgSentence = sentences.length ? wordCount / sentences.length : wordCount;
  const paragraphs = answer.split(/\n\s*\n/).filter((p) => p.trim()).length;
  const filler = (lower.match(/\b(um+|uh+|like|basically|actually|stuff|things)\b/g) ?? []).length;

  // Correctness: keyword coverage of the model points, capped when too
  // short to demonstrate understanding or an explicit "don't know".
  let correctness = 25 + coverage * 70;
  if (wordCount < 20) correctness = Math.min(correctness, 40);
  else if (wordCount < 45) correctness = Math.min(correctness, 65);
  if (dontKnow) correctness = Math.min(correctness, 20);

  // Depth: substance (length bands) + reasoning markers + coverage.
  const lengthScore =
    wordCount >= 220 ? 45 : wordCount >= 150 ? 40 : wordCount >= 100 ? 34 : wordCount >= 60 ? 26 : wordCount >= 30 ? 16 : 6;
  let depth = lengthScore + Math.min(reasoningMarkers * 6, 24) + coverage * 26;
  if (dontKnow) depth = Math.min(depth, 15);

  // Examples: concrete evidence markers + measurable detail.
  let examples = 15 + Math.min(exampleMarkers * 18, 54) + (hasNumbers ? 18 : 0);
  if (wordCount < 30) examples = Math.min(examples, 35);
  if (dontKnow) examples = Math.min(examples, 10);

  // Communication: structure, sentence length, signposting, filler.
  let communication = 45;
  if (sentences.length >= 3) communication += 15;
  if (signposts >= 2) communication += 14;
  else if (signposts === 1) communication += 7;
  if (paragraphs >= 2 || /\n\s*[-*•]/.test(answer)) communication += 8;
  if (avgSentence >= 10 && avgSentence <= 26) communication += 12;
  else if (avgSentence > 40) communication -= 12;
  communication -= Math.min(filler * 3, 15);
  if (wordCount < 20) communication = Math.min(communication, 45);

  const criteria: Record<RubricCriterion, CriterionScore> = {
    correctness: {
      score: clamp100(correctness),
      explanation: dontKnow
        ? "The answer says you don't know — in a real interview, reason aloud from what you do know instead of stopping."
        : `Covered about ${Math.round(coverage * 100)}% of the key ideas in the model points (${hits.length}/${pointKeywords.length} concepts detected). ${
            coverage >= 0.5
              ? "Core concepts are present."
              : "Compare with the model points below and add the missing concepts."
          }`,
    },
    depth: {
      score: clamp100(depth),
      explanation: `${wordCount} words with ${reasoningMarkers} reasoning marker(s) (because / however / trade-off…). ${
        wordCount < 60
          ? "Aim for 120–200 words: definition, how it works, trade-off."
          : reasoningMarkers < 2
            ? "Add why/how reasoning and one trade-off to go deeper."
            : "Good substance — keep explaining the why, not just the what."
      }`,
    },
    examples: {
      score: clamp100(examples),
      explanation:
        exampleMarkers > 0
          ? `Concrete example detected${hasNumbers ? " with measurable detail — that makes impact believable" : "; add an honest number (users, time, accuracy) to strengthen it"}.`
          : "No concrete example detected. Add one from a project, class work or hackathon — abstract answers score lower.",
    },
    communication: {
      score: clamp100(communication),
      explanation: `${sentences.length} sentence(s), average ${Math.round(avgSentence)} words each, ${signposts} signpost(s). ${
        signposts >= 2
          ? "Clear structure — easy for an interviewer to follow."
          : "Signpost your structure: first… then… finally… so the interviewer can follow."
      }${filler >= 4 ? " Watch filler words (like / basically / stuff)." : ""}`,
    },
  };

  const overallScore = clamp100(
    RUBRIC_CRITERIA.reduce(
      (sum, { key, weight }) => sum + criteria[key].score * weight,
      0,
    ),
  );

  const strengths: string[] = [];
  const improvements: string[] = [];
  for (const { key, label } of RUBRIC_CRITERIA) {
    if (criteria[key].score >= 70) strengths.push(`${label} is a strength (${Math.round(criteria[key].score)}/100).`);
    else if (criteria[key].score < 50)
      improvements.push(`Work on ${label.toLowerCase()} (${Math.round(criteria[key].score)}/100) — see the explanation below.`);
  }
  if (!strengths.length)
    strengths.push("You attempted the question directly — now add evidence and structure.");
  if (!improvements.length)
    improvements.push("Polish: rehearse this answer aloud in under two minutes.");

  return {
    criteria,
    overallScore,
    strengths,
    improvements,
    modelPoints,
    wordCount,
    keywordCoverage: coverage,
  };
}

/** Deterministic narrative used when no live AI provider is available. */
export function deterministicNarrative(
  rubric: RubricResult,
  topic: string | null,
): string {
  return [
    `Overall ${Math.round(rubric.overallScore)}/100 (${SCORE_LABEL.toLowerCase()}) for this ${topic ?? "interview"} answer (${rubric.wordCount} words).`,
    "",
    "What worked:",
    ...rubric.strengths.map((item) => `- ${item}`),
    "",
    "Improve next:",
    ...rubric.improvements.map((item) => `- ${item}`),
    "",
    "Model points to cover:",
    ...rubric.modelPoints.map((point) => `- ${point}`),
    "",
    "Practise the improved version out loud twice; aim for 120–200 spoken words.",
  ].join("\n");
}

/* ------------------------------------------------------------------ */
/* Session report + progress                                           */
/* ------------------------------------------------------------------ */

export interface SessionReport {
  averageScore: number | null;
  byCriteria: Record<RubricCriterion, number | null>;
  answeredCount: number;
  totalQuestions: number;
  topic: string | null;
  difficulty: string | null;
  label: string;
}

interface FeedbackLike {
  criteria?: Partial<Record<RubricCriterion, { score?: unknown }>>;
  overallScore?: unknown;
}

const asNumber = (value: unknown): number | null =>
  typeof value === "number" && Number.isFinite(value) ? value : null;

export function buildReport(args: {
  topic: string | null;
  difficulty: string | null;
  answers: { score: number | string | null; feedback: unknown }[];
}): SessionReport {
  const answered = args.answers.filter(
    (answer) => asNumber(typeof answer.score === "string" ? Number(answer.score) : answer.score) != null,
  );
  const scores = answered
    .map((answer) => asNumber(typeof answer.score === "string" ? Number(answer.score) : answer.score))
    .filter((score): score is number => score != null);
  const byCriteria = Object.fromEntries(
    RUBRIC_CRITERIA.map(({ key }) => {
      const values = answered
        .map((answer) =>
          asNumber((answer.feedback as FeedbackLike | null)?.criteria?.[key]?.score),
        )
        .filter((score): score is number => score != null);
      return [
        key,
        values.length
          ? clamp100(values.reduce((a, b) => a + b, 0) / values.length)
          : null,
      ];
    }),
  ) as Record<RubricCriterion, number | null>;

  return {
    averageScore: scores.length
      ? clamp100(scores.reduce((a, b) => a + b, 0) / scores.length)
      : null,
    byCriteria,
    answeredCount: answered.length,
    totalQuestions: args.answers.length,
    topic: args.topic,
    difficulty: args.difficulty,
    label: SCORE_LABEL,
  };
}

export interface TopicProgress {
  topic: string;
  sessions: number;
  completedSessions: number;
  answeredQuestions: number;
  averageScore: number | null;
  lastPractisedAt: string | null;
}

/** Progress per topic across all 11 topics (zeros included for the UI grid). */
export function progressByTopic(
  sessions: {
    id: string;
    topic: string | null;
    status: string;
    started_at: string;
  }[],
  answers: { session_id: string; score: number | string | null; answer_text: string | null }[],
): TopicProgress[] {
  const topicOfSession = new Map(sessions.map((s) => [s.id, s.topic]));
  return INTERVIEW_TOPICS.map((topic) => {
    const topicSessions = sessions.filter((s) => s.topic === topic);
    const topicAnswers = answers.filter(
      (a) => topicOfSession.get(a.session_id) === topic && a.answer_text != null,
    );
    const scores = topicAnswers
      .map((a) => asNumber(typeof a.score === "string" ? Number(a.score) : a.score))
      .filter((score): score is number => score != null);
    return {
      topic,
      sessions: topicSessions.length,
      completedSessions: topicSessions.filter((s) => s.status === "completed").length,
      answeredQuestions: topicAnswers.length,
      averageScore: scores.length
        ? clamp100(scores.reduce((a, b) => a + b, 0) / scores.length)
        : null,
      lastPractisedAt: topicSessions[0]?.started_at ?? null,
    };
  });
}
