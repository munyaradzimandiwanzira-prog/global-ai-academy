---
id: neo4j
title: Neo4j & Graph Databases
short: NEO4J
category: databases
level: intermediate
language: cypher
color: "#0B6E99"
icon: "🕸️"
order: 33
premium: true
preview: 3
summary: Think in connections. Model data as a graph, query it with Cypher, find paths, communities and fraud rings, organise it with taxonomies and ontologies, and use Neo4j as the knowledge layer for GraphRAG and agent memory. Every query runs on a live practice graph in your browser.
tags: [neo4j, graph database, cypher, knowledge graph, ontology, taxonomy, rdf, graphrag, graph data science, nosql]
---

# Why Graph Databases? {#intro}

Most data is about **things** and the **connections** between them: students and the courses they take, accounts and the money they send, roads between towns, ideas that mention each other. A relational database stores things in tables and rebuilds the connections at query time with **JOINs**. A **graph database** stores the connections themselves, so following them is cheap.

Ask "which friends of my friends took a course I haven't?" in SQL and you write three or four JOINs that get slower as tables grow. In a graph you **walk** from one node to its neighbours: the cost depends on how much of the graph you touch, not on how big the whole database is. This property is called **index-free adjacency**.

```sketch
title: Tables vs a graph
caption: The same three facts. In tables the links are foreign keys you JOIN at query time; in a graph the links are stored relationships you walk.
cellW: 190
cellH: 120
nodes:
  - id: students
    label: Students
    sub: id, name
    col: 0
    row: 0
    shape: db
  - id: enrol
    label: Enrolments
    sub: student_id, course_id
    col: 0
    row: 1
    shape: db
  - id: courses
    label: Courses
    sub: id, title
    col: 0
    row: 2
    shape: db
  - id: tendai
    label: Tendai
    sub: ":Student"
    col: 2.2
    row: 0.4
    shape: circle
    tone: teal
  - id: py
    label: Python
    sub: ":Course"
    col: 3.6
    row: 1.2
    shape: circle
    tone: gold
  - id: farai
    label: Farai
    sub: ":Student"
    col: 2.2
    row: 2
    shape: circle
    tone: teal
edges:
  - from: students
    to: enrol
    label: JOIN
    dashed: true
  - from: enrol
    to: courses
    label: JOIN
    dashed: true
  - from: tendai
    to: py
    label: ENROLLED_IN
  - from: farai
    to: py
    label: ENROLLED_IN
  - from: tendai
    to: farai
    label: FRIENDS_WITH
groups:
  - label: Relational
    nodes: [students, enrol, courses]
  - label: Graph
    nodes: [tendai, py, farai]
    tone: teal
```

## When a graph is the right tool

| Use a graph when… | Typical examples |
|---|---|
| Questions follow **chains** of relationships of unknown length | Prerequisites, supply chains, org charts, "how are these two connected?" |
| The **shape** of connections matters | Fraud rings, communities, influencers, bottlenecks |
| Data is **highly connected** and the schema keeps changing | Knowledge graphs, master data, IT networks |
| You want AI to **reason over facts** | GraphRAG, agent memory, recommendation |

Graphs are **not** a replacement for every database. Bulk aggregates over one big table (total sales per month) are what relational and analytical databases do best. Many real systems use both: Postgres for transactions, Neo4j for connected questions.

## Neo4j in one paragraph

**Neo4j** is the most widely used graph database. It stores a **property graph**, is queried with **Cypher** (the language this track teaches), runs on your laptop, in Docker, or fully managed in the cloud as **Neo4j AuraDB** (with a free tier), and has a **Graph Data Science** library for algorithms such as PageRank and community detection. Cypher's core ideas are now also standardised as **GQL** (ISO/IEC 39075), so the skills transfer.

> **How you'll practise.** Every query block on this track runs on a small **in-browser practice graph** that behaves like Neo4j for the Cypher you learn here. Each run starts from fresh data, so experiment freely. When you're ready, the **Graph Lab** puts you in a simulated job with real tickets to solve.

```cypher run title="Your first graph query"
// dataset: skuru
// Return every student and the courses they are enrolled in.
MATCH (s:Student)-[e:ENROLLED_IN]->(c:Course)
RETURN s, e, c
```

Click the nodes in the result to see their properties.

```quiz
- q: Why are multi-hop questions fast in a graph database?
  options: ["Graphs compress data better", "Relationships are stored directly, so the database walks from node to neighbour instead of joining whole tables", "Graphs keep everything in RAM", "Cypher is compiled to C"]
  answer: 1
  explain: This is index-free adjacency. The cost depends on the part of the graph you touch, not on total table sizes.
- q: Which job is usually better suited to a relational or analytical database than a graph?
  options: ["Finding fraud rings", "Shortest route between two stops", "Total sales per month across one large table", "Course prerequisite chains"]
  answer: 2
- q: What is GQL?
  options: ["Google's query language", "An ISO standard graph query language that shares Cypher's core ideas", "A GraphQL extension", "Neo4j's admin console"]
  answer: 1
```

# The Property Graph Model {#model}

A **property graph** has four building blocks:

| Building block | What it is | Example |
|---|---|---|
| **Node** | A thing (an entity) | Tendai, Python Basics, Harare |
| **Label** | The node's type; a node can have several | `:Student`, `:Course`, `:Person:Customer` |
| **Relationship** | A directed, **typed** connection between two nodes | `(:Student)-[:ENROLLED_IN]->(:Course)` |
| **Property** | A key–value pair on a node **or** a relationship | `name: 'Tendai'`, `progress: 100` |

Relationships always have **exactly one type** and **one direction**, but you can query them in either direction. They can carry properties, which is how you store facts *about the connection*, such as when someone enrolled or how much money was sent.

```sketch
title: Anatomy of a property graph
caption: Labels say what a node is, properties describe it, and the relationship has its own type, direction and properties.
cellW: 235
nodes:
  - id: s
    label: Tendai
    sub: "name, city, year"
    col: 0
    row: 0
    shape: circle
    tone: teal
    w: 0.75
    h: 1.05
  - id: mid
    shape: dot
    col: 1
    row: 0
  - id: c
    label: Python Basics
    sub: "code, hours, level"
    col: 2
    row: 0
    shape: circle
    tone: gold
    w: 0.85
    h: 1.05
  - id: lab
    label: "label :Student"
    col: 0
    row: 1.3
    shape: note
  - id: rel
    label: "type ENROLLED_IN"
    sub: "{progress: 100}"
    col: 1
    row: 1.3
    shape: note
  - id: lab2
    label: "label :Course"
    col: 2
    row: 1.3
    shape: note
edges:
  - from: s
    to: mid
    arrow: none
  - from: mid
    to: c
    label: ENROLLED_IN
  - from: lab
    to: s
    dashed: true
    arrow: none
  - from: rel
    to: mid
    dashed: true
    arrow: none
  - from: lab2
    to: c
    dashed: true
    arrow: none
```

## Cypher is ASCII art

Cypher describes patterns the way you would draw them on paper:

```text
(n)                         a node, bound to the variable n
(s:Student)                 a node with the label Student
(c:Course {code: 'PY101'})  a node with a property filter
-[:ENROLLED_IN]->           a relationship of type ENROLLED_IN pointing right
<-[:TEACHES]-               a relationship pointing left
-[:FRIENDS_WITH]-           either direction
-[e:ENROLLED_IN]->          the relationship bound to the variable e
```

Put them together and you have a **pattern**: `(s:Student)-[:ENROLLED_IN]->(c:Course {level: 'advanced'})` reads "a student enrolled in an advanced course".

```cypher run title="Explore the whole practice graph"
// dataset: skuru
MATCH (n)
RETURN n
LIMIT 60
```

```cypher run title="What labels and relationship types exist?"
// dataset: skuru
MATCH (n)
RETURN labels(n) AS label, count(*) AS nodes
ORDER BY nodes DESC
```

## Naming conventions

| Element | Convention | Example |
|---|---|---|
| Labels | PascalCase, singular noun | `:Student`, `:BankAccount` |
| Relationship types | UPPER_SNAKE_CASE, a verb | `:ENROLLED_IN`, `:SENT_MONEY_TO` |
| Properties | camelCase | `firstName`, `createdAt` |

```exercise
prompt: Complete the pattern "a Teacher who TEACHES a Course".
lang: cypher
code: |
  MATCH (t:___)-[:___]->(c:Course)
  RETURN t.name, c.title
answers: [Teacher, TEACHES]
hint: Labels are PascalCase nouns; relationship types are UPPER_SNAKE_CASE verbs.
```

```quiz
- q: Where can properties be stored in a property graph?
  options: ["Only on nodes", "Only on relationships", "On both nodes and relationships", "Only in a separate table"]
  answer: 2
- q: How many types does a relationship have?
  options: ["Zero or more", "Exactly one", "One per direction", "As many as you like"]
  answer: 1
- q: What does -[:FRIENDS_WITH]- (no arrow) match?
  options: ["Nothing; arrows are required", "Relationships in either direction", "Only outgoing relationships", "Only relationships with no properties"]
  answer: 1
```

# Reading Data with MATCH {#match}

Almost every read query has this shape:

```text
MATCH   <pattern>          find matching parts of the graph
WHERE   <conditions>       keep only some of them (optional)
RETURN  <what to show>     choose columns
ORDER BY … SKIP … LIMIT …  sort and page (optional)
```

## Step by step

**1. Match a label and return properties**

```cypher run title="All students"
// dataset: skuru
MATCH (s:Student)
RETURN s.name, s.city, s.year
ORDER BY s.name
```

**2. Filter.** Inline `{key: value}` handles equality; `WHERE` handles everything else: `<`, `>=`, `<>`, `IN [...]`, `STARTS WITH`, `CONTAINS`, `ENDS WITH`, `IS NULL`, `AND`, `OR`, `NOT`.

```cypher run title="Filtering with WHERE"
// dataset: skuru
MATCH (s:Student)
WHERE s.city IN ['Harare', 'Bulawayo'] AND s.year >= 2
RETURN s.name, s.city, s.year
ORDER BY s.year DESC, s.name
```

**3. Follow a relationship.** Put the relationship in the pattern. Name it (`e`) when you need its properties.

```cypher run title="Who has finished which course?"
// dataset: skuru
MATCH (s:Student)-[e:ENROLLED_IN]->(c:Course)
WHERE e.progress = 100
RETURN s.name AS student, c.title AS course
ORDER BY student
```

**4. Chain hops.** Patterns can be as long as the question.

```cypher run title="Which teachers teach Rudo?"
// dataset: skuru
MATCH (:Student {name: 'Rudo'})-[:ENROLLED_IN]->(c:Course)<-[:TEACHES]-(t:Teacher)
RETURN DISTINCT t.name, collect(c.title) AS courses
```

**5. Check that something does *not* exist** with a pattern predicate in `WHERE`.

```cypher run title="Courses with no prerequisites"
// dataset: skuru
MATCH (c:Course)
WHERE NOT (c)-[:REQUIRES]->()
RETURN c.code, c.title
ORDER BY c.code
```

## Common mistakes

| Mistake | What happens | Fix |
|---|---|---|
| Two unconnected patterns `MATCH (a:Student), (c:Course)` | Every student × every course (a **cartesian product**) | Connect them: `(a)-[:ENROLLED_IN]->(c)` |
| Forgetting `DISTINCT` | Duplicate rows when several paths lead to the same node | `RETURN DISTINCT …` |
| Comparing a missing property | `null` is never equal to anything, so the row is dropped | Use `IS NULL` / `coalesce()` |
| Wrong direction arrow | No results | Drop the arrow `-[:T]-` to test, then fix it |

```exercise
prompt: Return course titles longer than 20 hours, longest first.
lang: cypher
code: |
  MATCH (c:Course)
  ___ c.hours > 20
  RETURN c.title, c.hours
  ORDER BY c.hours ___
answers: [WHERE, DESC]
```

```exercise
prompt: Find students who are friends with Tendai in either direction.
lang: cypher
code: |
  MATCH (:Student {name: 'Tendai'})-[:FRIENDS_WITH]___(f:Student)
  RETURN f.name
answers: ["-"]
hint: Leave the arrow off so both directions match.
```

````challenge
id: neo4j-match-harare
title: Harare learners and their courses
difficulty: easy
lang: cypher
prompt: |
  Return each student from **Harare** and the **title** of every course they are enrolled in, one row per enrolment, sorted by student name and then course title.

  Your output must be two columns, e.g. `Farai | HTML & CSS`.
starter: |
  // dataset: skuru
  MATCH (s:Student)
  RETURN s.name
expectedOutput: |
  Farai | HTML & CSS
  Farai | Python Basics
  Tatenda | Machine Learning
  Tatenda | Python Basics
  Tatenda | RAG Systems
  Tendai | Machine Learning
  Tendai | Python Basics
  Tendai | SQL for Data
````

```quiz
- q: What does MATCH (a:Student), (c:Course) RETURN a, c produce?
  options: ["Students and the courses they take", "Every student paired with every course", "An error", "Only students with courses"]
  answer: 1
  explain: Two unconnected patterns create a cartesian product. Connect them with a relationship.
- q: Which clause removes duplicate rows?
  options: ["UNIQUE", "DISTINCT", "GROUP BY", "FILTER"]
  answer: 1
- q: How do you keep courses that have no outgoing REQUIRES relationship?
  options: ["WHERE c.REQUIRES IS NULL", "WHERE NOT (c)-[:REQUIRES]->()", "MATCH (c) WITHOUT REQUIRES", "OPTIONAL MATCH only"]
  answer: 1
```

# Aggregation and WITH {#aggregation}

Cypher has no `GROUP BY`. When `RETURN` mixes **aggregates** (`count`, `sum`, `avg`, `min`, `max`, `collect`) with plain values, the plain values become the **grouping keys** automatically.

```cypher run title="Learners per course"
// dataset: skuru
MATCH (s:Student)-[:ENROLLED_IN]->(c:Course)
RETURN c.title AS course, count(s) AS learners, round(avg(s.year), 1) AS avgYear
ORDER BY learners DESC, course
```

`collect()` turns many rows into one list per group, which is handy for building JSON for an API or context for an LLM:

```cypher run title="Each teacher's courses as a list"
// dataset: skuru
MATCH (t:Teacher)-[:TEACHES]->(c:Course)
RETURN t.name, collect(c.code) AS courses, size(collect(c.code)) AS n
ORDER BY n DESC
```

## WITH: pipelines inside one query

`WITH` ends one stage and starts the next, exactly like a `RETURN` that the query keeps using. You use it to **filter on aggregates** (like SQL's `HAVING`), to **limit before expanding**, and to keep a query readable.

```sketch
title: A WITH pipeline
caption: Each stage passes only the columns named in WITH to the next stage.
cellW: 210
nodes:
  - id: m
    label: MATCH
    sub: student → course rows
    col: 0
    row: 0
    shape: round
    tone: sky
  - id: w
    label: WITH s, count(c) AS n
    sub: one row per student
    col: 1
    row: 0
    shape: round
    tone: gold
  - id: f
    label: WHERE n >= 3
    sub: keep busy students
    col: 2
    row: 0
    shape: round
    tone: rose
  - id: r
    label: RETURN
    sub: name, n
    col: 3
    row: 0
    shape: round
    tone: teal
edges:
  - from: m
    to: w
  - from: w
    to: f
  - from: f
    to: r
```

```cypher run title="Students taking three or more courses"
// dataset: skuru
MATCH (s:Student)-[:ENROLLED_IN]->(c:Course)
WITH s, count(c) AS n
WHERE n >= 3
RETURN s.name, n
ORDER BY s.name
```

```cypher run title="Top 2 courses first, then expand to their skills"
// dataset: skuru
MATCH (s:Student)-[:ENROLLED_IN]->(c:Course)
WITH c, count(s) AS learners
ORDER BY learners DESC
LIMIT 2
MATCH (c)-[:TEACHES_SKILL]->(k:Skill)
RETURN c.title, learners, collect(k.name) AS skills
```

## UNWIND: from a list back to rows

```cypher run title="UNWIND a list"
// dataset: skuru
UNWIND ['PY101', 'SQL101', 'ZZZ999'] AS code
OPTIONAL MATCH (c:Course {code: code})
RETURN code, c.title AS title
```

`OPTIONAL MATCH` is Cypher's **outer join**: when nothing matches, the variables are `null` instead of the row disappearing.

```exercise
prompt: Count enrolments per city and keep cities with more than 3.
lang: cypher
code: |
  MATCH (s:Student)-[:ENROLLED_IN]->(:Course)
  ___ s.city AS city, count(*) AS n
  WHERE n > 3
  RETURN city, n
answers: [WITH]
```

````challenge
id: neo4j-skill-demand
title: Skill demand report
difficulty: medium
lang: cypher
prompt: |
  The school wants to know which **skills** are most in demand. For each `Skill`, count the **distinct students** enrolled in any course that teaches it. Return the skill name and the count, highest first, ties broken by skill name. Only include skills with at least 2 students.
starter: |
  // dataset: skuru
  MATCH (k:Skill)
  RETURN k.name
expectedOutput: |
  Python | 4
  Embeddings | 3
  Prompting | 3
  Statistics | 3
  Cypher | 2
  HTML | 2
  SQL | 2
  Tool calling | 2
````

```quiz
- q: In RETURN c.title, count(s), what is c.title?
  options: ["A sort key", "The grouping key", "Ignored", "An error without GROUP BY"]
  answer: 1
- q: Which is Cypher's equivalent of SQL's HAVING?
  options: ["FILTER", "WITH … WHERE", "RETURN … WHERE", "HAVING"]
  answer: 1
- q: What does OPTIONAL MATCH do when nothing matches?
  options: ["Drops the row", "Returns null for the new variables and keeps the row", "Throws an error", "Creates the missing nodes"]
  answer: 1
```

# Paths and Shortest Routes {#paths}

A **path** is an alternating chain of nodes and relationships. Graph databases shine when a question needs paths of **unknown length**.

## Variable-length patterns

| Pattern | Meaning |
|---|---|
| `-[:REQUIRES*]->` | 1 or more hops |
| `-[:REQUIRES*2]->` | exactly 2 hops |
| `-[:REQUIRES*1..3]->` | between 1 and 3 hops |
| `-[:REQUIRES*0..]->` | 0 or more (includes the start node itself) |

```cypher run title="Every prerequisite of Agentic AI, at any depth"
// dataset: skuru
MATCH p = (:Course {code: 'AI310'})-[:REQUIRES*]->(pre:Course)
RETURN pre.code, length(p) AS depth
ORDER BY depth, pre.code
```

Assign the whole path to a variable (`p = …`) and use `length(p)`, `nodes(p)` and `relationships(p)`.

## Shortest paths

`shortestPath()` finds the path with the **fewest relationships** using breadth-first search: explore everything one hop away, then two hops, and stop as soon as the target appears.

```sketch
title: Breadth-first search for the shortest path
caption: BFS explores in rings. The first time it reaches Budiriro, it has found a path with the fewest hops.
cellW: 170
cellH: 110
nodes:
  - id: a
    label: Fourth St
    col: 0
    row: 1
    shape: circle
    tone: gold
  - id: b
    label: Copa
    col: 1
    row: 1
    shape: circle
    tone: sky
  - id: m
    label: Msasa
    col: 1
    row: 2.2
    shape: circle
    tone: sky
  - id: c
    label: Mbare
    col: 2
    row: 1.6
    shape: circle
    tone: teal
  - id: w
    label: Warren Pk
    col: 2
    row: 0.3
    shape: circle
    tone: teal
  - id: g
    label: Glen View
    col: 3
    row: 1
    shape: circle
    tone: grape
  - id: z
    label: Budiriro
    col: 4
    row: 1
    shape: circle
    tone: rose
edges:
  - from: a
    to: b
    label: hop 1
  - from: a
    to: m
    label: hop 1
  - from: b
    to: c
    label: hop 2
  - from: b
    to: w
    label: hop 2
  - from: c
    to: g
    label: hop 3
  - from: w
    to: g
    dashed: true
  - from: g
    to: z
    label: hop 4
```

```cypher run title="Fewest kombi rides from Fourth Street to Budiriro"
// dataset: transit
MATCH p = shortestPath((a:Stop {name: 'Fourth Street'})-[:ROUTE*]->(b:Stop {name: 'Budiriro'}))
RETURN p, length(p) AS rides
```

```cypher run title="Add up minutes and fares along the path"
// dataset: transit
MATCH p = shortestPath((:Stop {name: 'Fourth Street'})-[:ROUTE*]->(:Stop {name: 'Budiriro'}))
UNWIND relationships(p) AS leg
RETURN sum(leg.mins) AS minutes, sum(leg.fare) AS fare
```

> **Fewest hops is not always fastest.** `shortestPath` counts relationships. To minimise **minutes**, use a **weighted** algorithm such as Dijkstra or A*, which Neo4j provides in the **Graph Data Science** library (`gds.shortestPath.dijkstra`). You'll implement Dijkstra yourself in the algorithms lesson.

## Cycles

A pattern can start and end on the same node. In payments data, money that returns to where it started is a red flag.

```cypher run title="Money that comes back in exactly three transfers"
// dataset: fraud
MATCH p = (a:Account)-[:SENT*3]->(a)
RETURN p
LIMIT 3
```

> **Performance tip.** Unbounded patterns like `*` can explode on big graphs. In production always set an upper bound (`*1..6`), filter by relationship type, and start from a specific node.

```exercise
prompt: Match prerequisites exactly two hops away from Agentic AI.
lang: cypher
code: |
  MATCH (:Course {code: 'AI310'})-[:REQUIRES*___]->(pre)
  RETURN pre.code
answers: ["2"]
```

````challenge
id: neo4j-two-hop-friends
title: Friends of friends
difficulty: medium
lang: cypher
prompt: |
  Find people **exactly two FRIENDS_WITH hops** away from **Farai** (either direction) who are **not** Farai and **not** already direct friends of Farai. Return their names, each once, sorted.
starter: |
  // dataset: skuru
  MATCH (me:Student {name: 'Farai'})
  RETURN me.name
expectedOutput: |
  Nyasha
  Tatenda
````

```quiz
- q: What does -[:R*1..3]-> match?
  options: ["Exactly 3 hops", "Between 1 and 3 hops", "1 or 3 hops only", "At least 3 hops"]
  answer: 1
- q: What does shortestPath minimise?
  options: ["Total of a weight property", "The number of relationships", "Query time", "The number of labels"]
  answer: 1
- q: Why should variable-length patterns have an upper bound in production?
  options: ["Cypher requires it", "The number of paths can grow explosively on large graphs", "Upper bounds make results sorted", "Neo4j charges per hop"]
  answer: 1
```

# Writing Data: CREATE, MERGE, SET, DELETE {#writing}

| Clause | Does | Watch out for |
|---|---|---|
| `CREATE` | Always creates new nodes/relationships | Running twice creates duplicates |
| `MERGE` | Finds the **whole pattern**, or creates it if missing | Merge on a unique key, not on many properties |
| `SET` | Adds or updates properties and labels | `SET n = {…}` replaces **all** properties; `+=` merges |
| `REMOVE` | Removes properties or labels | |
| `DELETE` | Deletes nodes/relationships | A node with relationships needs `DETACH DELETE` |

```cypher run title="Create two nodes and a relationship"
// dataset: empty
CREATE (a:Person {name: 'Rumbi', city: 'Harare'})-[:WORKS_AT {since: 2024}]->(c:Company {name: 'Skuru Learning'})
RETURN a, c
```

## MERGE makes writes safe to repeat

Data pipelines retry. Agents call tools twice. Use `MERGE` on a **unique key** so repeated runs do not create duplicates, and use `ON CREATE SET` / `ON MATCH SET` for the other properties.

```cypher run title="Idempotent upsert"
// dataset: skuru
MERGE (s:Student {name: 'Kudzai'})
  ON CREATE SET s.city = 'Chitungwiza', s.year = 1, s.created = true
  ON MATCH SET s.seenAgain = true;
MERGE (s:Student {name: 'Kudzai'})
  ON CREATE SET s.city = 'Chitungwiza', s.year = 1, s.created = true
  ON MATCH SET s.seenAgain = true;
MATCH (s:Student {name: 'Kudzai'})
RETURN count(s) AS copies, s.created, s.seenAgain
```

> **The MERGE trap.** `MERGE (a:Student {name: 'Kudzai'})-[:ENROLLED_IN]->(c:Course {code: 'PY101'})` merges the **whole pattern**: if the relationship does not exist it creates a **new** student *and* a **new** course. Instead, `MERGE` or `MATCH` each node first, then `MERGE` the relationship between the bound variables.

```cypher run title="The right way to merge a relationship"
// dataset: skuru
MATCH (c:Course {code: 'PY101'})
MERGE (s:Student {name: 'Kudzai'})
MERGE (s)-[:ENROLLED_IN {progress: 0}]->(c)
RETURN s, c
```

## Updating and deleting

```cypher run title="Update progress, then remove a course"
// dataset: skuru
MATCH (:Student {name: 'Chipo'})-[e:ENROLLED_IN]->(:Course {code: 'WEB101'})
SET e.progress = 50;
MATCH (c:Course {code: 'WEB101'})
DETACH DELETE c;
MATCH (c:Course) RETURN count(c) AS coursesLeft
```

## Loading data in real Neo4j

In a real database you load files with `LOAD CSV` (or the Data Importer in Aura), batching large files:

```cypher
LOAD CSV WITH HEADERS FROM 'file:///students.csv' AS row
CALL (row) {
  MERGE (s:Student {email: row.email})
  SET s.name = row.name, s.city = row.city
} IN TRANSACTIONS OF 1000 ROWS
```

Always **create a uniqueness constraint first** (next lessons) so `MERGE` is fast and duplicates are impossible.

```exercise
prompt: Make this enrolment safe to run twice.
lang: cypher
code: |
  MATCH (c:Course {code: 'SQL101'})
  ___ (s:Student {name: 'Rumbi'})
  ___ (s)-[:ENROLLED_IN]->(c)
answers: [MERGE, MERGE]
```

```quiz
- q: You run CREATE (:Student {name: 'Ana'}) three times. How many Ana nodes exist?
  options: ["1", "3", "0", "An error is raised"]
  answer: 1
- q: What does SET n = {name: 'X'} do to n's other properties?
  options: ["Keeps them", "Removes them, leaving only name", "Doubles them", "Converts them to strings"]
  answer: 1
  explain: "= replaces the whole property map; use += to merge."
- q: Why does MERGE (a:X {k:1})-[:R]->(b:Y {k:2}) sometimes create duplicate nodes?
  options: ["MERGE is buggy", "MERGE matches or creates the whole pattern, so if the relationship is missing it creates both nodes again", "Because of indexes", "It never does"]
  answer: 1
```

# Graph Data Modeling {#modeling}

Good models make queries short and fast. Start from the **questions** the business needs answered, not from the tables you already have.

## A step-by-step method

1. **Write the questions** in plain language ("Which customers share a phone with a flagged customer?").
2. **Circle the nouns** → candidate **node labels** (Customer, Phone, Account).
3. **Underline the verbs** → candidate **relationship types** (USES, OWNS, SENT).
4. **Sketch an example** with real data on paper, then check each question is a short walk on your sketch.
5. **Decide property vs node**: if you will *filter by it or connect through it*, make it a node; if it just describes something, keep it a property.
6. **Add constraints** for every key you `MERGE` on.
7. **Refactor** when a new question needs it. Graphs change shape easily.

```sketch
title: Modeling a mobile-money domain
caption: Phone and Device are nodes, not properties, because fraud questions connect people THROUGH them.
cellW: 180
cellH: 115
nodes:
  - id: p1
    label: Person
    col: 0
    row: 0.5
    shape: circle
    tone: teal
  - id: p2
    label: Person
    col: 0
    row: 2
    shape: circle
    tone: teal
  - id: ph
    label: Phone
    col: 1.3
    row: 1.25
    shape: circle
    tone: rose
  - id: a1
    label: Account
    col: 2.6
    row: 0.5
    shape: circle
    tone: gold
  - id: a2
    label: Account
    col: 2.6
    row: 2
    shape: circle
    tone: gold
  - id: d
    label: Device
    col: 1.3
    row: 2.75
    shape: circle
    tone: rose
edges:
  - from: p1
    to: ph
    label: USES_PHONE
  - from: p2
    to: ph
    label: USES_PHONE
  - from: p2
    to: d
    label: USES_DEVICE
  - from: p1
    to: a1
    label: OWNS
    bend: 25
  - from: p2
    to: a2
    label: OWNS
    bend: -25
  - from: a1
    to: a2
    label: "SENT {amount}"
```

## Design decisions you will meet

| Situation | Choice | Why |
|---|---|---|
| A fact about a connection (amount, date) | Relationship property | Keeps it on the edge it describes |
| A connection that itself has connections (an Order with many Products, a Payment approved by a Manager) | **Intermediate node** (`(:Order)`) | Relationships cannot point at relationships |
| A category you filter by often (`status: 'active'`) | Extra **label** (`:Active`) | Labels are indexed and cheap to filter |
| A value shared by many nodes and used to connect them (phone, city, device) | **Node** | Lets you walk *through* it |
| Time series or events | `(:Event)` nodes linked with `NEXT` | Makes ordering a walk |
| One node with millions of relationships (a "supernode", e.g. `:Country`) | Avoid traversing through it; add more specific nodes or labels | Keeps traversals small |

```sketch
title: Relationship property vs intermediate node
caption: When the connection needs its own connections, promote it to a node.
cellW: 175
nodes:
  - id: c1
    label: Customer
    col: 0
    row: 0
    shape: circle
    tone: teal
  - id: p1
    label: Product
    col: 2
    row: 0
    shape: circle
    tone: gold
  - id: c2
    label: Customer
    col: 0
    row: 1.5
    shape: circle
    tone: teal
  - id: o
    label: Order
    sub: "date, total"
    col: 1.5
    row: 1.5
    shape: circle
    tone: grape
  - id: p2
    label: Product
    col: 3
    row: 1
    shape: circle
    tone: gold
  - id: p3
    label: Product
    col: 3
    row: 2
    shape: circle
    tone: gold
edges:
  - from: c1
    to: p1
    label: "BOUGHT {date}"
  - from: c2
    to: o
    label: PLACED
  - from: o
    to: p2
    label: CONTAINS
  - from: o
    to: p3
    label: CONTAINS
```

```quiz
- q: In a fraud model, should a phone number be a property or a node?
  options: ["A property on Person", "A node, so you can find people connected through the same phone", "A label", "A relationship type"]
  answer: 1
- q: When should you introduce an intermediate node such as Order?
  options: ["Never", "When the connection itself needs to connect to other things", "When there are more than 10 properties", "Only for dates"]
  answer: 1
- q: What is a supernode?
  options: ["The first node created", "A node with a huge number of relationships that slows traversals", "A node with many labels", "Neo4j's admin node"]
  answer: 1
```

# Indexes, Constraints and Performance {#performance}

Neo4j finds the **starting nodes** of a pattern with **indexes**, then walks relationships. Fast queries come from fast starting points and short walks.

## Constraints and indexes you will use

```cypher
// Unique key: also creates an index, and makes MERGE fast and safe
CREATE CONSTRAINT student_email IF NOT EXISTS
FOR (s:Student) REQUIRE s.email IS UNIQUE;

// Range index for lookups and ranges on a property
CREATE INDEX course_level IF NOT EXISTS FOR (c:Course) ON (c.level);

// Full-text index for keyword search
CREATE FULLTEXT INDEX chunk_text IF NOT EXISTS FOR (c:Chunk) ON EACH [c.text];

// Vector index for semantic search over embeddings (GraphRAG)
CREATE VECTOR INDEX chunk_embedding IF NOT EXISTS
FOR (c:Chunk) ON c.embedding
OPTIONS { indexConfig: { `vector.dimensions`: 1536, `vector.similarity_function`: 'cosine' } };

SHOW INDEXES;
```

## Reading a query plan

Prefix a query with `EXPLAIN` (plan only) or `PROFILE` (runs it and counts **db hits**). Look for:

| Operator | Good or bad? | Meaning |
|---|---|---|
| `NodeUniqueIndexSeek` / `NodeIndexSeek` | Good | Started from an index |
| `NodeByLabelScan` | OK on small labels | Read every node with that label |
| `AllNodesScan` | Usually bad | Read every node in the database |
| `CartesianProduct` | Usually a bug | Two unconnected patterns |
| `Expand(All)` with huge rows | Watch | A traversal fanning out |

## Habits of fast Cypher

1. **Anchor** every pattern on an indexed property (`{email: $email}`).
2. **Use parameters** (`$email`) instead of string-building. They are faster (cached plans) and stop **Cypher injection**.
3. **Bound** variable-length patterns and name relationship types.
4. **Filter early**, `LIMIT` early with `WITH … LIMIT`, then expand.
5. **Batch writes** (`CALL { … } IN TRANSACTIONS`) and use `UNWIND $rows` for bulk loads from code.

```quiz
- q: Which plan operator usually signals a missing index or a bad start point?
  options: ["NodeUniqueIndexSeek", "AllNodesScan", "ProduceResults", "Projection"]
  answer: 1
- q: Why use $parameters instead of putting values into the query string?
  options: ["Parameters look nicer", "Plan caching and protection against Cypher injection", "They are required by Neo4j", "They make results sorted"]
  answer: 1
- q: What does a uniqueness constraint give you besides preventing duplicates?
  options: ["Nothing else", "An index that makes lookups and MERGE fast", "Automatic backups", "Vector search"]
  answer: 1
```

# Graph Algorithms {#algorithms}

Queries answer questions you already know how to ask. **Graph algorithms** find structure you did not know was there: who is central, which groups exist, what is similar. In Neo4j they live in the **Graph Data Science (GDS)** library, run on an in-memory **projection** of the graph.

| Family | Algorithm | Answers |
|---|---|---|
| Centrality | Degree, **PageRank**, Betweenness | Who is important or a bottleneck? |
| Community | **Louvain**, Label Propagation, WCC | Which groups belong together? Fraud rings? |
| Similarity | Node Similarity (Jaccard), KNN | Who behaves alike? Recommendations |
| Path finding | **Dijkstra**, A*, BFS | Cheapest or fastest route |
| Embeddings | FastRP, Node2Vec | Turn graph position into vectors for ML |

Real GDS usage looks like this (static example):

```cypher
// 1. Project a graph into memory
CALL gds.graph.project('money', 'Account', {SENT: {properties: 'amount'}});
// 2. Run PageRank and write the score back to each node
CALL gds.pageRank.write('money', {writeProperty: 'pagerank'});
// 3. Use it like any property
MATCH (a:Account) RETURN a.number, a.pagerank ORDER BY a.pagerank DESC LIMIT 5;
```

## Build PageRank yourself

PageRank imagines a random surfer who follows links, and sometimes (probability `1 - d`) jumps to a random node. A node's score is the share of time the surfer spends there. Important nodes are those that important nodes point to.

```python run title="PageRank from first principles"
# Who receives money from well-connected accounts?
edges = [("ML-1002", "ML-1003"), ("ML-1003", "ML-1004"), ("ML-1004", "ML-1002"),
         ("ML-1007", "ML-1009"), ("ML-1009", "ML-1003"), ("ML-1001", "ML-1005"),
         ("ML-1005", "ML-1006"), ("ML-1006", "ML-1008"), ("ML-1008", "ML-1006"), ("ML-1005", "ML-1008")]
nodes = sorted({n for e in edges for n in e})
out = {n: [b for a, b in edges if a == n] for n in nodes}

d, N = 0.85, len(nodes)
rank = {n: 1 / N for n in nodes}
for step in range(50):
    new = {n: (1 - d) / N for n in nodes}
    for n in nodes:
        targets = out[n] or nodes          # a dead end shares its rank with everyone
        for t in targets:
            new[t] += d * rank[n] / len(targets)
    rank = new

for n, r in sorted(rank.items(), key=lambda x: -x[1])[:4]:
    print(f"{n}  {r:.3f}")
print("total", round(sum(rank.values()), 3))
```

## Dijkstra: the fastest route, not the fewest hops

```python run title="Dijkstra with a priority queue"
import heapq

routes = {
    "Fourth Street": {"Copacabana": 5, "Msasa": 20},
    "Copacabana": {"Avondale": 15, "Borrowdale": 25, "Mbare Musika": 10, "Warren Park": 20},
    "Mbare Musika": {"Glen View": 20},
    "Warren Park": {"Kuwadzana": 15, "Glen View": 25},
    "Glen View": {"Budiriro": 10},
}

def dijkstra(start, goal):
    queue = [(0, start, [start])]
    best = {start: 0}
    while queue:
        mins, stop, path = heapq.heappop(queue)
        if stop == goal:
            return mins, path
        for nxt, cost in routes.get(stop, {}).items():
            total = mins + cost
            if total < best.get(nxt, float("inf")):
                best[nxt] = total
                heapq.heappush(queue, (total, nxt, path + [nxt]))
    return None

mins, path = dijkstra("Fourth Street", "Budiriro")
print(" → ".join(path))
print(mins, "minutes")
```

## Communities: connected components

```python run title="Find rings of people who share phones or devices"
shared = [("Blessing", "Tapiwa"), ("Tapiwa", "Precious"), ("Blessing", "Rutendo"),
          ("Munashe", "Simba"), ("Lindiwe", "Munashe")]
people = {p for pair in shared for p in pair} | {"Kuda"}

parent = {p: p for p in people}
def find(p):
    while parent[p] != p:
        parent[p] = parent[parent[p]]   # path compression
        p = parent[p]
    return p
for a, b in shared:
    parent[find(a)] = find(b)

groups = {}
for p in people:
    groups.setdefault(find(p), []).append(p)
for g in sorted(groups.values(), key=len, reverse=True):
    print(len(g), sorted(g))
```

This is **Weakly Connected Components** (WCC), the first algorithm fraud teams run: every component with several people sharing identifiers deserves a look.

```quiz
- q: Which algorithm family would you use to find groups of accounts that transact mostly with each other?
  options: ["Centrality", "Community detection (e.g. Louvain)", "Path finding", "Sorting"]
  answer: 1
- q: In PageRank, what does the damping factor d = 0.85 model?
  options: ["The surfer follows a link 85% of the time and jumps randomly 15% of the time", "85% of nodes are ignored", "Rank is reduced by 15% per hop forever", "The graph is 85% connected"]
  answer: 0
- q: Why use Dijkstra instead of shortestPath for journey planning?
  options: ["Dijkstra is older", "Dijkstra minimises total weight such as minutes; shortestPath minimises hops", "shortestPath cannot handle directions", "Dijkstra uses less memory always"]
  answer: 1
```

# Taxonomies, Ontologies and Knowledge Graphs {#ontologies}

Job adverts for AI and data roles keep using three words that sound alike: **taxonomy**, **ontology** and **knowledge graph**. They are not rival technologies, and you do not have to choose one. They are **layers that work together**:

- A **taxonomy** says **where a thing sits**: Computing → Artificial intelligence → Machine learning → Deep learning.
- An **ontology** says **what things are and how they may connect**: a *Learner* is a kind of *Person*; only a *Teacher* can `TEACHES` a *Course*; `REQUIRES` is transitive.
- A **knowledge graph** holds **the real facts**, organised by the other two: Rudo completed ML201, which is about Machine learning, which is part of AI.

> **Memory trick: the library.** The shelf signs (Computing › AI › Machine learning) are the **taxonomy**. The library's rules ("only members borrow books", "a book has exactly one ISBN", "a member can borrow at most 5") are the **ontology**. The actual books, members and loans in the system are the **knowledge graph**.

> **Memory trick: language.** A taxonomy is a **vocabulary list sorted into groups**, an ontology is the **grammar** that says which words can go together, and a knowledge graph is the **book written** with them.

This lesson goes from beginner to advanced. Everything runs on a new practice graph, `ontology`, that holds all three layers at once, so one query can use them together.

```sketch
title: Three layers, one graph
caption: The taxonomy, the ontology and the data are all nodes and relationships in one database, so a single Cypher query can use all three.
cellW: 220
cellH: 160
nodes:
  - id: tax
    label: "Taxonomy\nwhere it sits"
    sub: Concept -BROADER-> Concept
    col: 0
    row: 0
    shape: round
    tone: sky
  - id: data
    label: "Data\nwhat is true"
    sub: Course, Learner, Certificate
    col: 0
    row: 1
    shape: round
    tone: gold
  - id: onto
    label: "Ontology\nwhat it means"
    sub: Class, SUBCLASS_OF, RelDef
    col: 0
    row: 2
    shape: round
    tone: grape
  - id: q
    label: One Cypher query
    sub: reads all three layers
    col: 2
    row: 1
    shape: pill
    tone: teal
edges:
  - from: data
    to: tax
    label: ABOUT
  - from: onto
    to: data
    label: types & rules
  - from: q
    to: tax
  - from: q
    to: data
  - from: q
    to: onto
groups:
  - label: Knowledge graph (one database)
    nodes: [tax, data, onto]
    tone: teal
```

## The practice graph

Pick the **Course catalogue knowledge graph** (`// dataset: ontology` on the first line). It has:

| Layer | Nodes | Relationships |
|---|---|---|
| Taxonomy | 18 `:Concept` subjects, each with `name` and a list of synonyms `alt` | `(:Concept)-[:BROADER]->(:Concept)` points from the narrower subject to the broader one |
| Ontology | 9 `:Class` nodes and 6 `:RelDef` (relationship definitions) | `SUBCLASS_OF`, plus `DOMAIN` and `RANGE` on each `RelDef` |
| Data | 10 `:Course`, 5 `:Learner`, 3 `:Teacher`, 4 `:Certificate` | `ABOUT`, `REQUIRES`, `TEACHES`, `ENROLLED_IN`, `EARNED`, `CERTIFIES` |

One fact breaks the rules on purpose. Finding it is part of the lesson.

```cypher run title="Count what is in each layer"
// dataset: ontology
MATCH (n)
RETURN labels(n) AS kind, count(*) AS how_many
ORDER BY how_many DESC
```

```quiz
- q: "Which one answers the question: where does Deep learning sit among our subjects?"
  options: ["The taxonomy", "The ontology", "The instance data", "The vector index"]
  answer: 0
- q: "A rule says only a Teacher can TEACHES a Course. Which layer holds that rule?"
  options: ["The taxonomy", "The ontology", "The instance data", "None: graphs cannot hold rules"]
  answer: 1
- q: "Which statement about the three terms is true?"
  options: ["You must choose one of the three", "A knowledge graph is what you build; taxonomies and ontologies organise it", "An ontology is a bigger knowledge graph", "A taxonomy needs RDF"]
  answer: 1
```

# Level 1: Taxonomies {#taxonomies}

A **taxonomy** sorts things into **categories and sub-categories**. Each step down is more specific. You use one every day: shop menus (Groceries › Fruit › Apples), app stores, the Dewey decimal shelves in a library, and our own course catalogue filters.

The key relationship has many names. **SKOS**, the web standard for taxonomies, calls it `broader` and `narrower`. Others say `PARENT_OF`, `SUBCATEGORY_OF` or `IS_A`. In our graph it is `BROADER`, pointing **from the narrow subject up to the broad one**:

```sketch
title: Our subject taxonomy (part of it)
caption: Arrows point from the narrower subject to the broader one. Knowledge graphs has two parents.
cellW: 165
cellH: 100
nodes:
  - id: comp
    label: Computing
    col: 2
    row: 0
    shape: pill
    tone: teal
  - id: data
    label: Data
    col: 0.5
    row: 1
  - id: ai
    label: "Artificial\nintelligence"
    col: 3
    row: 1
  - id: dbs
    label: Databases
    col: 0.5
    row: 2
  - id: ml
    label: "Machine\nlearning"
    col: 3.4
    row: 2
  - id: genai
    label: Generative AI
    col: 4.7
    row: 2
  - id: gdb
    label: "Graph\ndatabases"
    col: 0.5
    row: 3
  - id: kgs
    label: "Knowledge\ngraphs"
    col: 1.6
    row: 4
    tone: gold
  - id: dl
    label: Deep learning
    col: 3.4
    row: 3
  - id: rag
    label: RAG
    col: 4.7
    row: 3
edges:
  - from: data
    to: comp
  - from: ai
    to: comp
  - from: dbs
    to: data
  - from: ml
    to: ai
  - from: genai
    to: ai
  - from: gdb
    to: dbs
  - from: dl
    to: ml
  - from: rag
    to: genai
  - from: kgs
    to: gdb
  - from: kgs
    to: ai
```

## Read a taxonomy

The first job is always the same: **walk the tree**. Variable-length patterns do this in one line.

```cypher run title="A breadcrumb: from Deep learning up to the top"
// dataset: ontology
MATCH path = (:Concept {name: 'Deep learning'})-[:BROADER*0..]->(root:Concept)
WHERE NOT (root)-[:BROADER]->()
UNWIND nodes(path) AS step
WITH path, collect(step.name) AS breadcrumb
RETURN breadcrumb
```

Three ideas are packed in there:

1. `*0..` means "zero or more hops". **Zero** includes the starting node itself, which is what you want for "this subject and everything around it".
2. `WHERE NOT (root)-[:BROADER]->()` keeps only the **top** of the tree: a node with nothing broader than it.
3. `nodes(path)` returns the nodes along the path in order. `UNWIND` then `collect` turns them into a list of names.

> **Hint:** `*0..` vs `*1..`. Use `*0..` when the starting subject should count too ("courses about AI, including AI itself"). Use `*1..` when you only want what is strictly above or below it ("all of AI's sub-topics, not AI").

Now go the other way: **everything under a subject**.

```cypher run title="Every subject inside Artificial intelligence"
// dataset: ontology
MATCH (c:Concept)-[:BROADER*0..]->(:Concept {name: 'Artificial intelligence'})
RETURN c.name AS concept
ORDER BY concept
```

## Use the taxonomy on real data

This is the reason taxonomies exist. A course is tagged with **one specific subject** (Deep Learning is `ABOUT` Deep learning), yet it should appear when a learner filters by **any broader subject**.

```cypher run title="All AI courses, however deep their subject sits"
// dataset: ontology
MATCH (course:Course)-[:ABOUT]->(:Concept)-[:BROADER*0..]->(:Concept {name: 'Artificial intelligence'})
RETURN course.code, course.title
ORDER BY course.code
```

Without the taxonomy you would need a hard-coded list (`WHERE topic IN ['AI', 'ML', 'DL', 'RAG', ...]`) that silently goes out of date the day someone adds a new subject. With it, adding `(:Concept {name: 'Computer vision'})-[:BROADER]->(ml)` makes every query above include computer vision courses automatically.

> **Concept trick: "tag narrow, search broad".** Always tag data with the **most specific** subject you know, and let the taxonomy answer broad questions. If you tag a Deep Learning course with both "Deep learning" and "AI", you now have two facts to keep in sync.

```cypher run title="How many courses sit under each top-level subject?"
// dataset: ontology
MATCH (top:Concept)
WHERE NOT (top)-[:BROADER]->()
OPTIONAL MATCH (course:Course)-[:ABOUT]->(:Concept)-[:BROADER*0..]->(top)
RETURN top.name AS subject, count(DISTINCT course) AS courses
ORDER BY courses DESC, subject
```

Why `count(DISTINCT course)`? Because **Knowledge graphs** has two parents, there are two paths from it up to Computing. Without `DISTINCT`, the KG310 course would be counted twice.

## Synonyms: the controlled vocabulary

People search for "ML", "AI", "Maths", "JS". A taxonomy usually records one **preferred label** per concept and any number of **alternative labels**. In SKOS these are `skos:prefLabel` and `skos:altLabel`. Ours are `name` and the list `alt`.

```cypher run title="Find a concept by any of its names"
// dataset: ontology
MATCH (c:Concept)
WHERE toLower(c.name) = toLower('ml') OR 'ML' IN c.alt
RETURN c.name, c.alt
```

A more robust search lowercases every label first, then uses the taxonomy to find courses:

```cypher run title="Search 'Neural Networks' and find the right courses"
// dataset: ontology
WITH toLower('Neural Networks') AS search
MATCH (hit:Concept)
UNWIND (hit.alt + [hit.name]) AS label
WITH search, hit, label
WHERE toLower(label) = search
MATCH (course:Course)-[:ABOUT]->(:Concept)-[:BROADER*0..]->(hit)
RETURN DISTINCT hit.name AS matched_concept, course.title
```

This is a **controlled vocabulary** at work: many words people use, one concept the system understands. It is the cheapest search improvement you will ever ship, and it is exactly what an AI assistant needs before it writes a query (more on that in the AI section).

## Polyhierarchy: one child, two parents

Real subjects do not fit one tree. Knowledge graphs belong to both **Graph databases** and **Artificial intelligence**. A taxonomy that allows several parents is called a **polyhierarchy**.

```cypher run title="Subjects with more than one parent"
// dataset: ontology
MATCH (c:Concept)-[:BROADER]->(p:Concept)
WITH c, count(p) AS parents, collect(p.name) AS under
WHERE parents > 1
RETURN c.name, under
```

```cypher run title="Depth of every subject (notice Knowledge graphs twice)"
// dataset: ontology
MATCH path = (c:Concept)-[:BROADER*0..]->(root:Concept)
WHERE NOT (root)-[:BROADER]->()
RETURN c.name AS concept, length(path) AS depth, root.name AS root
ORDER BY root, depth, concept
```

Knowledge graphs is 2 hops from Computing through AI and 4 hops through Data › Databases › Graph databases. Graphs handle this naturally. A folder system or a single `parent_id` column in SQL cannot.

> **Hint:** polyhierarchy is powerful but it duplicates rows in path queries. Get into the habit of `DISTINCT` (or `min(length(path))` for the shortest depth) whenever a path walks a taxonomy.

## Keep a taxonomy healthy

Taxonomies rot quietly. These checks are worth running on every import. All of them should return **no rows** on a clean graph.

```cypher run title="Cycles: a subject that is (eventually) broader than itself"
// dataset: ontology
MATCH (c:Concept)-[:BROADER*1..]->(c)
RETURN c.name AS in_a_cycle
```

```cypher run title="Duplicate synonyms: one label pointing at two concepts"
// dataset: ontology
MATCH (c:Concept)
UNWIND c.alt AS label
WITH label, collect(c.name) AS concepts
WHERE size(concepts) > 1
RETURN label, concepts
```

```cypher run title="Leaves: the most specific subjects (good tagging targets)"
// dataset: ontology
MATCH (c:Concept)
WHERE NOT ()-[:BROADER]->(c)
RETURN c.name AS leaf
ORDER BY leaf
```

## Designing a good taxonomy

| Rule | Why | Bad example → better |
|---|---|---|
| Pass the **"is a kind of / is part of"** test at every step | Each child should really belong under its parent | "Python › Beginner" (a level is not a kind of Python) → put level in a property |
| Keep **one kind of thing per tree** | Mixing topics with formats or levels breaks filters | "AI › Videos" → a separate `format` facet |
| Give each level **similar breadth** | Users can scan siblings and compare | "Computing" next to "Python decorators" |
| Use **one preferred label**, many synonyms | Search works, reports stay consistent | Three nodes: ML, Machine Learning, machine-learning → one node with `alt` |
| Point relationships **one way only** | Store `BROADER`; query either direction | Storing both `BROADER` and `NARROWER` doubles the work and drifts |
| **Tag at the leaves** | Broad questions come for free | A course tagged AI, ML and DL at once |

> **Concept trick: facets.** When you find yourself wanting two trees (topic **and** level **and** format), you want **facets**: several small, independent taxonomies. Our `/courses` page works exactly like this: subject, level, format and length are separate filters you can combine.

```exercise
prompt: Return every subject inside Data, including Data itself.
lang: cypher
code: |
  // dataset: ontology
  MATCH (c:Concept)-[:BROADER*___..]->(:Concept {name: 'Data'})
  RETURN c.name
answers: ["0"]
hint: Zero hops means the starting node itself is included.
```

```exercise
prompt: Keep only top-level subjects, the ones with nothing broader.
lang: cypher
code: |
  // dataset: ontology
  MATCH (c:Concept)
  WHERE ___ (c)-[:BROADER]->()
  RETURN c.name
answers: [NOT]
```

````challenge
id: neo4j-ai-enrolments
title: Who is studying AI?
difficulty: medium
lang: cypher
prompt: |
  Using the **ontology** dataset, list every learner enrolled in a course whose subject is **anywhere under Artificial intelligence** (including AI itself). Return the learner's name, the course code and the progress, sorted by learner name and then course code.

  Output example: `Rudo | AI301 | 60`.
starter: |
  // dataset: ontology
  MATCH (l:Learner)-[e:ENROLLED_IN]->(c:Course)-[:ABOUT]->(:Concept {name: 'Artificial intelligence'})
  RETURN l.name, c.code, e.progress
expectedOutput: |
  Rudo | AI301 | 60
  Rudo | ML201 | 100
  Tendai | ML201 | 40
````

```quiz
- q: "What does -[:BROADER*0..]-> include that -[:BROADER*1..]-> does not?"
  options: ["Nothing; they are the same", "The starting node itself", "Only direct parents", "Relationships in both directions"]
  answer: 1
- q: "Why tag a course with its most specific subject only?"
  options: ["Graphs cannot store two ABOUT relationships", "The taxonomy answers broader questions, so extra tags only create facts to keep in sync", "It makes the node smaller", "SKOS requires it"]
  answer: 1
- q: "Knowledge graphs sits under two parents. What is that called?"
  options: ["A cycle", "A facet", "A polyhierarchy", "A transitive property"]
  answer: 2
- q: "In SKOS, which property holds a synonym such as 'ML'?"
  options: ["skos:broader", "skos:prefLabel", "skos:altLabel", "rdfs:subClassOf"]
  answer: 2
```

# Level 2: Ontologies {#ontology-basics}

A taxonomy only knows **where** things sit. It cannot say that a learner is a person, that only teachers teach, or that if ML201 requires PY101 and DL301 requires ML201 then DL301 also needs PY101. That is the job of an **ontology**: a formal, machine-readable description of a domain, its **kinds of things**, their **relationships** and the **rules** that connect them.

An ontology has a small set of building blocks. Learn these words; they appear in every standard and every interview:

| Building block | Plain meaning | In our graph |
|---|---|---|
| **Class** | A kind of thing | `(:Class {name: 'Learner'})` |
| **Subclass** | A more specific kind; everything true of the parent is true of the child | `(Learner)-[:SUBCLASS_OF]->(Person)` |
| **Individual / instance** | One real thing that belongs to a class | `(:Learner {name: 'Rudo'})` |
| **Property / relation** | A kind of link between things | `(:RelDef {name: 'TEACHES'})` |
| **Domain** | What kind of thing may sit at the **start** of the link | `TEACHES` → `DOMAIN` → Teacher |
| **Range** | What kind of thing may sit at the **end** of the link | `TEACHES` → `RANGE` → Course |
| **Characteristic** | Transitive, symmetric, inverse, functional (at most one value) | `REQUIRES {transitive: true}` |
| **Constraint** | A rule data must obey, such as "exactly one" | "Every certificate certifies exactly one course" |

> **Memory trick: domain = departure, range = arrival.** Domain and range both start with letters of where you leave from (**d**omain, **d**eparture) and arrive (**r**ange, a**r**rival). `(Teacher)-[:TEACHES]->(Course)`: you depart from a Teacher, you arrive at a Course.

> **Taxonomy vs ontology in one line:** a taxonomy's subject tree (Machine learning is under AI) is about **topics**; an ontology's class tree (Learner is a kind of Person) is about **types of things**. A course is *about* Machine learning; Rudo *is a* Learner. Do not mix the two trees.

## Read the ontology

```cypher run title="The class hierarchy"
// dataset: ontology
MATCH path = (c:Class)-[:SUBCLASS_OF*0..]->(:Class {name: 'Thing'})
RETURN c.name AS class, length(path) AS depth
ORDER BY depth, class
```

```cypher run title="Which relationships are allowed, from what to what"
// dataset: ontology
MATCH (def:RelDef)-[:DOMAIN]->(d:Class), (def)-[:RANGE]->(r:Class)
RETURN def.name AS relationship, d.name AS domain, r.name AS range, def.transitive AS transitive
ORDER BY relationship
```

That second table is your **schema contract**. It is what you would show a new developer, a data supplier, or an LLM that has to write Cypher for you.

## Inference: facts nobody stored

**Inference** means deriving new facts from stored facts plus rules. Three kinds come up all the time.

**1. Subclass inference.** Nobody labelled Rudo a `Person`. But Rudo is a Learner and Learner is a subclass of Person, so Rudo is a person. Ask the ontology which classes count as Person, then find the nodes:

```cypher run title="Every Person, worked out from the class hierarchy"
// dataset: ontology
MATCH (c:Class)-[:SUBCLASS_OF*0..]->(:Class {name: 'Person'})
WITH collect(c.name) AS personClasses
MATCH (n)
UNWIND labels(n) AS label
WITH n, label, personClasses
WHERE label IN personClasses
RETURN n.name AS person, label AS asserted_as
ORDER BY asserted_as, person
```

Add `(:Class {name: 'Mentor'})-[:SUBCLASS_OF]->(person)` tomorrow and this query includes mentors without a single change.

**2. Transitive inference.** `REQUIRES` is marked transitive: if A requires B and B requires C, then A requires C. Cypher's `*` does the chaining:

```cypher run title="Everything you need before Knowledge Graphs for AI"
// dataset: ontology
MATCH (:Course {code: 'KG310'})-[:REQUIRES*]->(pre:Course)
RETURN DISTINCT pre.code, pre.title
ORDER BY pre.code
```

```cypher run title="Where should a beginner start, and how far away is KG310?"
// dataset: ontology
MATCH path = (:Course {code: 'KG310'})-[:REQUIRES*]->(pre:Course)
WHERE NOT (pre)-[:REQUIRES]->()
RETURN pre.code AS starting_point, max(length(path)) AS steps_away
ORDER BY steps_away DESC, starting_point
```

**3. Rule-based inference.** Your own business rules. "A learner is ready for a course when every direct prerequisite is completed":

```cypher run title="Which new courses is Rudo ready for?"
// dataset: ontology
MATCH (l:Learner {name: 'Rudo'})
MATCH (next:Course)
WHERE NOT (l)-[:ENROLLED_IN]->(next)
OPTIONAL MATCH (next)-[:REQUIRES]->(pre:Course)
OPTIONAL MATCH (l)-[done:ENROLLED_IN {progress: 100}]->(pre)
WITH next, count(pre) AS needed, count(done) AS completed
WHERE needed = completed
RETURN next.code, next.title, needed AS prerequisites_met
ORDER BY prerequisites_met DESC, next.code
```

> **Hint: why two OPTIONAL MATCHes?** A course with no prerequisites has zero rows for `pre`. A plain `MATCH` would drop it, so beginner courses would never be recommended. `OPTIONAL MATCH` keeps the course with `needed = 0`, and `0 = 0` passes the filter.

## Two ways to use inferred facts

| Approach | How | Good when | Watch out for |
|---|---|---|---|
| **Infer at query time** | Walk `SUBCLASS_OF*` / `REQUIRES*` inside each query (as above) | Rules change often; the graph is small or medium | Every query pays for the walk |
| **Materialise** | Write the inferred facts into the graph once (extra labels, extra relationships) | Facts are read far more than they change; you need speed | Stale facts when the rules or data change: re-run the job |

Materialising labels is a one-liner per class. After this, `MATCH (p:Person)` is a fast label scan:

```cypher run title="Materialise: give every Learner and Teacher the Person label"
// dataset: ontology
MATCH (n:Learner) SET n:Person
WITH count(*) AS learners
MATCH (n:Teacher) SET n:Person
WITH learners, count(*) AS teachers
MATCH (p:Person)
RETURN learners, teachers, count(p) AS people
```

When you write **inferred relationships**, mark them, so you can tell stated facts from derived ones and delete or rebuild them safely:

```cypher run title="Infer interests from completed courses, and label them as inferred"
// dataset: ontology
MATCH (l:Learner)-[:ENROLLED_IN {progress: 100}]->(:Course)-[:ABOUT]->(:Concept)-[:BROADER]->(parent:Concept)
MERGE (l)-[r:INTERESTED_IN]->(parent)
ON CREATE SET r.inferred = true, r.rule = 'completed a course on a narrower topic'
RETURN l.name, parent.name, r.inferred
ORDER BY l.name, parent.name
```

> **Concept trick: "stated vs derived".** Always be able to answer "did a person or a rule say this?". A property like `inferred: true` (plus which rule) makes your graph auditable, which matters a lot once AI agents start reading it.

In real Neo4j you can also set labels from data with a dynamic label (recent Neo4j 5 versions), which turns the materialisation into one generic query:

```cypher
// Real Neo4j 5 (not the practice engine): add every superclass as a label.
MATCH (c:Class)-[:SUBCLASS_OF*1..]->(super:Class)
WHERE super.name <> 'Thing'
MATCH (n) WHERE c.name IN labels(n)
SET n:$(super.name)
```

## Validation: catch data that breaks the rules

An ontology is also a **test suite for your data**. The domain rule says only a `Teacher` (or a subclass of Teacher) can start a `TEACHES` relationship. Check every relationship against its definition:

```cypher run title="Domain check: who is using a relationship they are not allowed to?"
// dataset: ontology
MATCH (def:RelDef)-[:DOMAIN]->(dom:Class)
MATCH (allowed:Class)-[:SUBCLASS_OF*0..]->(dom)
WITH def, collect(allowed.name) AS okLabels
MATCH (a)-[r]->(b)
WHERE type(r) = def.name
UNWIND labels(a) AS l
WITH a, r, b, sum(CASE WHEN l IN okLabels THEN 1 ELSE 0 END) AS hits
WHERE hits = 0
RETURN type(r) AS relationship, coalesce(a.name, a.code, a.id) AS from, labels(a) AS from_labels, coalesce(b.name, b.code) AS to
```

There it is: **Farai**, a Learner, `TEACHES` JS101. Maybe a data-entry mistake, maybe an LLM extraction error, maybe Farai really is a peer tutor and the ontology needs a new class. The ontology does not decide which; it **surfaces the question**.

The range check is the mirror image, and on this graph it comes back clean:

```cypher run title="Range check: is every relationship pointing at the right kind of thing?"
// dataset: ontology
MATCH (def:RelDef)-[:RANGE]->(rng:Class)
MATCH (allowed:Class)-[:SUBCLASS_OF*0..]->(rng)
WITH def, collect(allowed.name) AS okLabels
MATCH (a)-[r]->(b)
WHERE type(r) = def.name
UNWIND labels(b) AS l
WITH r, b, sum(CASE WHEN l IN okLabels THEN 1 ELSE 0 END) AS hits
WHERE hits = 0
RETURN type(r) AS relationship, b
```

Cardinality rules ("exactly one", "at least one") are simple counts:

```cypher run title="Every certificate must certify exactly one course"
// dataset: ontology
MATCH (cert:Certificate)
OPTIONAL MATCH (cert)-[:CERTIFIES]->(c:Course)
WITH cert, count(c) AS courses
WHERE courses <> 1
RETURN cert.id, courses
```

```cypher run title="A course that requires itself can never be started"
// dataset: ontology
MATCH (c:Course)-[:REQUIRES*1..]->(c)
RETURN c.code AS impossible_course
```

> **Hint:** in real Neo4j you would back the simplest rules with **constraints** (`REQUIRE c.code IS UNIQUE`, property existence and property type constraints in Enterprise Edition) and run the richer checks like these on a schedule. In the RDF world the standard for this is **SHACL** (Shapes Constraint Language), covered below.

## Open world vs closed world (advanced)

This one trips up experienced engineers. Databases, including Neo4j, normally use the **closed-world assumption**: if a fact is not in the database, it is false. "Tendai has no certificate in ML" means he does not have one.

Classic ontology languages (OWL) use the **open-world assumption**: a missing fact is **unknown**, not false. If an OWL ontology says "every course has a teacher" and a course has no teacher in the data, an OWL reasoner does not report an error. It concludes that **some teacher exists that we have not been told about**.

| | Closed world (databases, SHACL, our Cypher checks) | Open world (OWL reasoning) |
|---|---|---|
| Missing fact means | False | Unknown |
| "Every course has a teacher" with no teacher stored | Violation, flag it | Fine: an unnamed teacher is assumed |
| Good for | Data quality, applications, validation | Merging knowledge from many sources on the web |

> **Concept trick:** when someone says "the ontology should have caught that missing value", the answer is usually: OWL **infers**, SHACL **validates**. Use validation for data quality.

```exercise
prompt: Find the class at the start of the TEACHES relationship.
lang: cypher
code: |
  // dataset: ontology
  MATCH (def:RelDef {name: 'TEACHES'})-[:___]->(c:Class)
  RETURN c.name
answers: [DOMAIN]
hint: Departure is the domain; arrival is the range.
```

```exercise
prompt: Return every course DL301 depends on, directly or indirectly.
lang: cypher
code: |
  // dataset: ontology
  MATCH (:Course {code: 'DL301'})-[:REQUIRES___]->(p:Course)
  RETURN DISTINCT p.code
answers: ["*"]
hint: A star with no numbers means one or more hops.
```

````challenge
id: neo4j-missing-prereqs
title: What is still in Rudo's way?
difficulty: hard
lang: cypher
prompt: |
  Rudo wants to take **KG310 (Knowledge Graphs for AI)**. Using the **ontology** dataset, list the code of every course KG310 requires, **directly or indirectly**, that Rudo has **not completed** (completed means an `ENROLLED_IN` relationship with `progress: 100`). Return one code per row, sorted.
starter: |
  // dataset: ontology
  MATCH (:Course {code: 'KG310'})-[:REQUIRES]->(pre:Course)
  RETURN pre.code
  ORDER BY pre.code
expectedOutput: |
  AI301
  DB220
  SQL101
````

```quiz
- q: "Rudo is stored only with the Learner label. Learner is a subclass of Person. What can a reasoner conclude?"
  options: ["Nothing new", "Rudo is a Person", "Every Person is a Learner", "Rudo is a Teacher"]
  answer: 1
- q: "What does the RANGE of TEACHES describe?"
  options: ["Who can teach", "What kind of thing can be taught (the end of the arrow)", "How many courses a teacher can have", "The teacher's subjects"]
  answer: 1
- q: "Which characteristic lets you conclude that KG310 requires PY101?"
  options: ["Symmetric", "Functional", "Transitive", "Inverse"]
  answer: 2
- q: "You materialised Person labels last month, then added a Mentor subclass. What is the risk?"
  options: ["None", "Mentors will not have the Person label until the job runs again", "Neo4j deletes the labels", "Queries will fail"]
  answer: 1
- q: "Under the open-world assumption, a course with no stored teacher is..."
  options: ["An error", "Proof that it has no teacher", "Unknown: a teacher may exist that we were not told about", "Deleted"]
  answer: 2
  explain: "OWL reasoners assume missing facts are unknown. Use SHACL or Cypher checks when you want missing data flagged."
```

# Level 3: Knowledge Graphs and the Standards Around Them {#kg-standards}

A **knowledge graph** is real-world things and their relationships, stored together with the **organising principles** (taxonomies, ontologies, business rules) that give them meaning. Neo4j describes four parts:

| Part | What it is | In our graph |
|---|---|---|
| **Nodes** | The things | Course, Learner, Teacher, Certificate, Concept |
| **Relationships** | Typed, directed links | `ENROLLED_IN`, `REQUIRES`, `ABOUT` |
| **Properties** | Key–value details on nodes **and** relationships | `progress: 60` on `ENROLLED_IN`, `year: 2026` on `EARNED` |
| **Organising principles** | The taxonomy and ontology, stored as nodes and relationships too | `Concept`, `Class`, `RelDef` |

Because the organising principles live **in the same graph**, one query can use all three layers at once:

```cypher run title="Which learners hold a certificate in anything under AI?"
// dataset: ontology
MATCH (l:Learner)-[:EARNED]->(:Certificate)-[:CERTIFIES]->(c:Course)-[:ABOUT]->(:Concept)-[:BROADER*0..]->(:Concept {name: 'Artificial intelligence'})
RETURN DISTINCT l.name AS certified_in_ai
```

```cypher run title="Recommend: courses on a sibling subject of something Rudo studies"
// dataset: ontology
MATCH (rudo:Learner {name: 'Rudo'})-[:ENROLLED_IN]->(:Course)-[:ABOUT]->(:Concept)-[:BROADER]->(shared:Concept)<-[:BROADER]-(:Concept)<-[:ABOUT]-(other:Course)
WHERE NOT (rudo)-[:ENROLLED_IN]->(other)
RETURN DISTINCT other.title AS recommended, shared.name AS because_both_are_about
ORDER BY recommended
```

The second query is a complete, **explainable** recommendation: it says *why* each course is suggested. Explainability is the main reason companies put knowledge graphs under AI systems.

## Do I need all of this on day one?

No. This is the most common beginner mistake. Neo4j's own advice is to **start with a small graph for one use case** and add organising principles only when a question needs them:

1. **Start**: nodes and relationships for one use case. No taxonomy, no ontology.
2. **Add a taxonomy** when people need to browse, filter or search by category.
3. **Add an ontology** when you need shared meaning across teams, inference, validation, or data exchange with other organisations.

| Situation | Use |
|---|---|
| Filter courses by subject, search with synonyms | Taxonomy |
| "Only teachers teach", "every certificate certifies one course", prerequisite chains | Ontology rules (as Cypher checks or constraints) |
| Exchange data with a hospital, bank, government or the open web | A **standard** ontology (SNOMED CT, FIBO, Schema.org) and RDF |
| Multi-hop questions, recommendations, fraud rings, GraphRAG, agent memory | A knowledge graph, organised by whichever of the above you need |

## Knowledge graph vs graph database

A common interview question:

- A **graph database** (Neo4j, for example) is **storage and query technology**: it stores nodes and relationships and lets you traverse them fast.
- A **knowledge graph** is **a way of organising data so it carries meaning**. It usually lives in a graph database, but it is defined by its organising principles, not by the software.

> **Memory trick:** a graph database is the **notebook**; a knowledge graph is **what you write in it, organised so others can understand it**. A notebook full of random phone numbers is still a notebook, not knowledge.

## RDF: the other way to build a knowledge graph

There are two main data models for knowledge graphs. You have been using the **property graph** model. The other is **RDF** (Resource Description Framework), a W3C standard from the Semantic Web.

In RDF, **every fact is a triple**: subject, predicate, object. Every thing and every relationship type is identified by a **URI** (a web address used as a global ID). Written in the **Turtle** format, part of our graph looks like this:

```turtle
@prefix ex:   <https://skurulearning.com/kg/> .
@prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#> .
@prefix skos: <http://www.w3.org/2004/02/skos/core#> .

# Ontology (RDFS / OWL)
ex:Learner     rdfs:subClassOf ex:Person .
ex:Teacher     rdfs:subClassOf ex:Person .
ex:teaches     rdfs:domain ex:Teacher ;
               rdfs:range  ex:Course .

# Taxonomy (SKOS)
ex:MachineLearning a skos:Concept ;
    skos:prefLabel "Machine learning"@en ;
    skos:altLabel  "ML"@en ;
    skos:broader   ex:ArtificialIntelligence .

# Data
ex:Rudo  a ex:Learner ;
         ex:enrolledIn ex:ML201 .
ex:ML201 a ex:Course ;
         ex:about ex:MachineLearning .
```

Read it aloud and it is just sentences: *Learner is a subclass of Person. Rudo is a Learner. Rudo is enrolled in ML201.* `a` is short for `rdf:type`, and `;` repeats the subject.

The query language for RDF is **SPARQL**. Here is "all AI courses, however deep their subject sits" in SPARQL and Cypher side by side:

```sparql
PREFIX ex:   <https://skurulearning.com/kg/>
PREFIX skos: <http://www.w3.org/2004/02/skos/core#>

SELECT ?code WHERE {
  ?course ex:about ?topic ;
          ex:code  ?code .
  ?topic  skos:broader* ex:ArtificialIntelligence .   # * = zero or more hops
}
```

```cypher
MATCH (course:Course)-[:ABOUT]->(:Concept)-[:BROADER*0..]->(:Concept {name: 'Artificial intelligence'})
RETURN course.code
```

Same idea, different syntax: SPARQL's `skos:broader*` is Cypher's `[:BROADER*0..]`.

### Where RDF gets awkward: facts about relationships

Rudo is enrolled in ML201 **with 100% progress**. In a property graph the progress lives on the relationship:

```cypher
(:Learner {name: 'Rudo'})-[:ENROLLED_IN {progress: 100, since: date('2026-03-02')}]->(:Course {code: 'ML201'})
```

A classic RDF triple has no place for `progress`. You either invent an extra node for the enrolment (called **reification**, the RDF version of a join table) or use the newer **RDF-star** syntax that lets a triple be the subject of another triple:

```turtle
# Option 1: an Enrolment node (classic RDF)
ex:enrol42 a ex:Enrolment ;
    ex:learner  ex:Rudo ;
    ex:course   ex:ML201 ;
    ex:progress 100 .

# Option 2: RDF-star, a statement about a statement
<< ex:Rudo ex:enrolledIn ex:ML201 >> ex:progress 100 .
```

RDF also struggles to say "Rudo enrolled in ML201 **twice**" (once in 2025, again in 2026), because two identical triples are the same triple. A property graph simply stores two relationships.

| | Property graph (Neo4j) | RDF triple store |
|---|---|---|
| Unit of data | Nodes and relationships with properties | Triples (subject, predicate, object) |
| Identity | Internal IDs plus your keys (`code`, `email`) | Global URIs |
| Properties on relationships | Built in | Reification or RDF-star |
| Same relationship twice between two nodes | Fine | Collapses into one triple |
| Query language | Cypher, ISO GQL | SPARQL |
| Schema | Optional; grows with the data | Usually an up-front ontology (RDFS/OWL) |
| Inference | Write it in queries or materialise it | Built-in reasoners (RDFS, OWL) |
| Strongest at | Applications, traversal speed, analytics, GraphRAG | Data exchange, reusing published ontologies |

Neo4j's Chief Scientist, Jim Webber, argues for property graphs as the default and RDF ideas layered in when needed. Remember the source is a graph database company. In practice many teams use **both**: RDF to exchange data with partners, a property graph to run the application.

## Shared vocabularies you will meet at work

The biggest benefit of ontologies is **agreement**: different organisations use the same terms, so data can be combined.

| Vocabulary | Field | What it gives you |
|---|---|---|
| **Schema.org** | The web | Types like `Course`, `Person`, `Organization` that Google and other search engines read |
| **SKOS** | Any | The standard for taxonomies and thesauri (`broader`, `prefLabel`, `altLabel`) |
| **FIBO** | Finance | Banks, loans, securities, ownership |
| **SNOMED CT** | Healthcare | Clinical terms: diseases, findings, procedures |
| **ESCO** | Jobs and skills | The European multilingual classification of skills, competences and occupations |

Schema.org is something you can use **today**. Adding this JSON-LD to a course page tells search engines exactly what the page offers, so it can appear as a rich course result:

```json
{
  "@context": "https://schema.org",
  "@type": "Course",
  "name": "Knowledge Graphs for AI",
  "courseCode": "KG310",
  "description": "Model data as a graph, add taxonomies and ontologies, and use them for GraphRAG.",
  "provider": { "@type": "Organization", "name": "Global AI Academy", "url": "https://skurulearning.com" },
  "coursePrerequisites": ["Graph Databases", "RAG Systems"],
  "educationalLevel": "Advanced"
}
```

JSON-LD **is** RDF, written as JSON. Every key maps to a URI in the Schema.org ontology.

## How a reasoner works, in 50 lines of Python

RDF tools come with **reasoners** that apply rules until nothing new appears. There is no magic: here is one written from scratch, with four real RDFS/OWL rules.

```python run title="A tiny triple store and reasoner"
# A tiny RDF-style triple store with four inference rules, in plain Python.
# Every fact is (subject, predicate, object), exactly like RDF.
facts = {
    ("Learner", "subClassOf", "Person"),
    ("Teacher", "subClassOf", "Person"),
    ("Person", "subClassOf", "Thing"),
    ("Certificate", "subClassOf", "Credential"),
    ("teaches", "domain", "Teacher"),
    ("teaches", "range", "Course"),
    ("requires", "type", "TransitiveProperty"),
    ("Rudo", "type", "Learner"),
    ("MsNcube", "teaches", "KG310"),           # nobody said what MsNcube or KG310 are...
    ("KG310", "requires", "AI301"),
    ("AI301", "requires", "ML201"),
    ("ML201", "requires", "PY101"),
}

def infer(facts):
    """Apply the rules until no new fact appears (a 'fixed point')."""
    facts = set(facts)
    rounds = 0
    while True:
        rounds += 1
        new = set()
        for (s, p, o) in facts:
            # Rule 1 (rdfs9): x is an A, and A is a subclass of B  =>  x is a B
            if p == "type":
                new |= {(s, "type", b) for (a, q, b) in facts if q == "subClassOf" and a == o}
            # Rule 2 (rdfs11): subClassOf is transitive
            if p == "subClassOf":
                new |= {(s, "subClassOf", c) for (b, q, c) in facts if q == "subClassOf" and b == o}
            # Rule 3 (rdfs2 / rdfs3): domain and range give types to both ends of a link
            for (prop, q, cls) in facts:
                if prop == p and q == "domain":
                    new.add((s, "type", cls))
                if prop == p and q == "range":
                    new.add((o, "type", cls))
            # Rule 4 (owl:TransitiveProperty): a->b and b->c  =>  a->c
            if (p, "type", "TransitiveProperty") in facts:
                new |= {(s, p, c) for (b, q, c) in facts if q == p and b == o}
        if new <= facts:
            return facts, rounds
        facts |= new

inferred, rounds = infer(facts)
for triple in sorted(inferred - facts):
    print("NEW:", *triple)
print(f"{len(facts)} stated + {len(inferred - facts)} inferred facts, after {rounds} rounds")
```

```output
NEW: AI301 requires PY101
NEW: KG310 requires ML201
NEW: KG310 requires PY101
NEW: KG310 type Course
NEW: Learner subClassOf Thing
NEW: MsNcube type Person
NEW: MsNcube type Teacher
NEW: MsNcube type Thing
NEW: Rudo type Person
NEW: Rudo type Thing
NEW: Teacher subClassOf Thing
12 stated + 11 inferred facts, after 3 rounds
```

Look closely at `MsNcube type Teacher`. The data never said Ms Ncube is a teacher; the **domain** rule concluded it because she `teaches`. In OWL, domain and range **create** types; they do not **check** them. That is the open-world assumption again, and it is why a Learner who `teaches` would quietly become a Teacher under OWL instead of being flagged. Want a check? Use validation (our Cypher domain check, or SHACL).

> **Try it:** add `("Farai", "type", "Learner")` and `("Farai", "teaches", "JS101")`, run it, and see Farai become both a Learner and a Teacher.

## Neo4j and RDF together: neosemantics (n10s)

**neosemantics** is a Neo4j Labs plugin that connects Neo4j to the RDF world. It runs on **self-hosted** Neo4j (Community and Enterprise), **not on Aura**; for Aura, the `rdflib-neo4j` Python library is the alternative. As a Labs project it is community-supported. What it does:

- **Import and export RDF** in Turtle, N-Triples, JSON-LD, RDF/XML and more, including RDF-star.
- **Import ontologies** (OWL, RDFS) and SKOS taxonomies as nodes and relationships.
- **Map** RDF names to Neo4j names (`ex:runsOn` → `RUNS_ON`).
- **Validate** the graph against **SHACL** shapes.
- **Infer** with simple procedures that walk class and category hierarchies.

```cypher
// 1) Once per database: n10s needs a uniqueness constraint on URIs, then a config
CREATE CONSTRAINT n10s_unique_uri FOR (r:Resource) REQUIRE r.uri IS UNIQUE;
CALL n10s.graphconfig.init({handleVocabUris: 'MAP'});

// 2) Look before you import, then import RDF data (a taxonomy, a product feed...)
CALL n10s.rdf.preview.fetch('https://example.org/subjects.ttl', 'Turtle');
CALL n10s.rdf.import.fetch('https://example.org/subjects.ttl', 'Turtle');

// 3) Import an OWL ontology's classes and properties
CALL n10s.onto.import.fetch('https://example.org/catalogue-ontology.ttl', 'Turtle');

// 4) Load SHACL rules and validate the whole graph
CALL n10s.validation.shacl.import.fetch('https://example.org/catalogue-shapes.ttl', 'Turtle');
CALL n10s.validation.shacl.validate();

// 5) Inference: every node that is a Person, directly or through a subclass
CALL n10s.inference.nodesLabelled('Person', {catLabel: 'Class', catNameProp: 'name', subCatRel: 'SUBCLASS_OF'})
YIELD node
RETURN node.name;
```

The URLs above are placeholders. The procedure names come from the neosemantics 4.3 reference.

A SHACL shape for our "only teachers teach" rule looks like this. Notice it **validates** (closed world), unlike `rdfs:domain`, which **infers**:

```turtle
@prefix sh: <http://www.w3.org/ns/shacl#> .
@prefix ex: <https://skurulearning.com/kg/> .

ex:TeachesShape a sh:NodeShape ;
    sh:targetSubjectsOf ex:teaches ;       # anything that teaches...
    sh:class ex:Teacher ;                  # ...must be a Teacher
    sh:message "Only teachers can teach a course." .

ex:CertificateShape a sh:NodeShape ;
    sh:targetClass ex:Certificate ;
    sh:property [
        sh:path ex:certifies ;
        sh:minCount 1 ; sh:maxCount 1 ;    # exactly one course
        sh:class ex:Course
    ] .
```

```quiz
- q: "What is the main difference between a graph database and a knowledge graph?"
  options: ["There is none", "A graph database is the storage technology; a knowledge graph is data organised with meaning, usually stored in one", "A knowledge graph must use RDF", "A graph database cannot store categories"]
  answer: 1
- q: "In RDF, how is 'Rudo enrolled in ML201' stored?"
  options: ["As a row in a table", "As one triple: subject, predicate, object", "As a JSON document", "As a node with a list property"]
  answer: 1
- q: "Why is 'progress: 60 on an enrolment' easier in a property graph?"
  options: ["Relationships can carry properties directly", "RDF cannot store numbers", "SPARQL has no WHERE", "Property graphs have no schema"]
  answer: 0
- q: "Which Cypher pattern matches SPARQL's skos:broader* ?"
  options: ["-[:BROADER]->", "-[:BROADER*1..]->", "-[:BROADER*0..]->", "<-[:BROADER]-"]
  answer: 2
- q: "Under OWL, Farai (a Learner) teaches JS101 and teaches has domain Teacher. What happens?"
  options: ["An error is raised", "Farai is inferred to also be a Teacher", "The fact is deleted", "Nothing"]
  answer: 1
  explain: "Domain and range infer types in OWL. To reject the fact, validate with SHACL or a Cypher check."
- q: "Which neosemantics feature checks data against rules such as 'exactly one course'?"
  options: ["n10s.rdf.import", "SHACL validation", "n10s.mapping.add", "n10s.graphconfig.init"]
  answer: 1
```

# Level 4: Knowledge Graphs for AI {#kg-for-ai}

Large language models are good with words and bad with **facts that connect**. A knowledge graph with a clear taxonomy and ontology gives an AI system three things a pile of text chunks cannot: **connected facts**, **shared meaning** and **rules it can be checked against**.

## Why plain vector RAG struggles

Standard RAG splits documents into chunks, embeds them, and fetches the chunks most similar to the question. That works for "what does the loan policy say?". It struggles with:

| Question type | Example | Why similarity search fails |
|---|---|---|
| **Multi-hop** | "Which teachers teach a prerequisite of KG310?" | The answer joins facts from different places; no single chunk is similar to the question |
| **Aggregation** | "Which subject has the most advanced courses?" | Needs counting over all data, not the top 5 chunks |
| **Hierarchy** | "Show me every AI course" | A chunk about RAG may never say the word "AI" |
| **Rules** | "Is Rudo ready for DL301?" | Needs prerequisites plus progress, applied as a rule |

Each of these is **one Cypher query** on the practice graph. The GraphRAG track builds the full pipeline; here we focus on what the taxonomy and ontology add.

## 1. The ontology is the extraction schema

When an LLM builds a knowledge graph from documents, the worst instruction is "extract everything". You get `LIKES`, `LOVES`, `ENJOYS` and `IS_FOND_OF` for the same idea. The fix is to give the model **your ontology**: the allowed entity types and relationship types, with their domains and ranges. That is exactly what the GraphRAG track's "schema-guided extraction" step does.

Then **check** what the model returns before it reaches the graph. Domain and range make that easy:

```python run title="Reject LLM-extracted facts that break the ontology"
# The ontology decides which facts an LLM is allowed to add to the graph.
ONTOLOGY = {
    "classes": {"Learner": "Person", "Teacher": "Person", "Person": None,
                "Course": None, "Concept": None},
    "relations": {                      # name: (domain, range)
        "TEACHES": ("Teacher", "Course"),
        "ENROLLED_IN": ("Learner", "Course"),
        "ABOUT": ("Course", "Concept"),
        "REQUIRES": ("Course", "Course"),
    },
}

def is_a(cls, target):
    """Walk up the subclass chain: is `cls` the same as, or a kind of, `target`?"""
    while cls is not None:
        if cls == target:
            return True
        cls = ONTOLOGY["classes"].get(cls)
    return False

# What an LLM extracted from: "Ms Ncube teaches Graph Databases, which needs SQL.
# Farai teaches JavaScript to himself and loves it. Graph Databases is about graphs."
entities = {"Ms Ncube": "Teacher", "Graph Databases": "Course", "SQL for Data": "Course",
            "Farai": "Learner", "JavaScript Basics": "Course", "graphs": "Concept"}
triples = [
    ("Ms Ncube", "TEACHES", "Graph Databases"),
    ("Graph Databases", "REQUIRES", "SQL for Data"),
    ("Farai", "TEACHES", "JavaScript Basics"),      # a Learner cannot TEACH
    ("Farai", "LOVES", "JavaScript Basics"),        # not in the ontology at all
    ("Graph Databases", "ABOUT", "graphs"),
    ("graphs", "ABOUT", "Graph Databases"),         # arrow pointing the wrong way
]

def check(s, rel, o):
    if rel not in ONTOLOGY["relations"]:
        return f"unknown relationship {rel}"
    dom, rng = ONTOLOGY["relations"][rel]
    if not is_a(entities[s], dom):
        return f"{s} is a {entities[s]}, but {rel} needs a {dom} on the left"
    if not is_a(entities[o], rng):
        return f"{o} is a {entities[o]}, but {rel} needs a {rng} on the right"
    return None

kept = []
for t in triples:
    problem = check(*t)
    print(("REJECT " if problem else "KEEP   ") + " -[".join(t[:2]) + "]-> " + t[2] + (f"   ({problem})" if problem else ""))
    if not problem:
        kept.append(t)
print(f"kept {len(kept)} of {len(triples)}")
```

```output
KEEP   Ms Ncube -[TEACHES]-> Graph Databases
KEEP   Graph Databases -[REQUIRES]-> SQL for Data
REJECT Farai -[TEACHES]-> JavaScript Basics   (Farai is a Learner, but TEACHES needs a Teacher on the left)
REJECT Farai -[LOVES]-> JavaScript Basics   (unknown relationship LOVES)
KEEP   Graph Databases -[ABOUT]-> graphs
REJECT graphs -[ABOUT]-> Graph Databases   (graphs is a Concept, but ABOUT needs a Course on the left)
kept 3 of 6
```

In production you would generate the model's structured-output schema **from the same ontology**, so the allowed types are written once:

```python
from typing import Literal
from pydantic import BaseModel

# ONTOLOGY is the dict from the example above. Building the schema from it means
# the prompt and the validator can never disagree.
CLASSES = tuple(ONTOLOGY["classes"])
RELATIONS = tuple(ONTOLOGY["relations"])

class Entity(BaseModel):
    name: str
    kind: Literal[CLASSES]          # the model can only choose a class from the ontology

class Fact(BaseModel):
    source: str
    type: Literal[RELATIONS]        # ...and only a relationship the ontology defines
    target: str

class Extraction(BaseModel):
    entities: list[Entity]
    facts: list[Fact]
```

> **Concept trick: "constrain, then check".** Constrain the model with the schema (it cannot invent `LOVES`), then check what it returns (it can still put a Learner where a Teacher belongs). Two layers catch far more than either alone.

## 2. The taxonomy grounds the question

Before an AI writes a query, map the user's words onto your concepts. "Any good **neural networks** courses?" contains none of the words in our course titles. The synonym search from Level 1 maps it to the concept **Deep learning**, and the taxonomy walk finds the right course. This step, called **entity linking** or **grounding**, makes Text2Cypher far more reliable:

1. Find concepts whose `name` or `alt` matches words in the question.
2. Give the LLM the matched concept names plus the schema contract (the `RelDef` table from Level 2).
3. Let it write Cypher that uses those exact names, then run the query **read-only**.

## 3. Multi-hop answers with a reason attached

A graph can return the **path** behind an answer, which an LLM can turn into an explanation and a citation:

```cypher run title="Every route from KG310 back to SQL for Data"
// dataset: ontology
MATCH path = (:Course {code: 'KG310'})-[:REQUIRES*]->(:Course {code: 'SQL101'})
UNWIND nodes(path) AS step
WITH path, collect(step.code) AS chain
RETURN chain, length(path) AS hops
ORDER BY hops
```

Both chains are true, and an assistant can say so: "KG310 needs Graph Databases directly, and also needs RAG Systems, which itself builds on Graph Databases; both lead back to SQL for Data."

## 4. Context graphs: memory of decisions

Neo4j now describes three layers that build on each other:

| Layer | Answers | Holds |
|---|---|---|
| **Graph** | What is connected? | Nodes and relationships |
| **Knowledge graph** | What does it mean? | The graph plus taxonomies, ontologies, business definitions |
| **Context graph** | What matters for this decision, right now? | The knowledge graph plus **conversation history** and **decision traces**: what was decided before, why, and how it turned out |

A decision trace turns "the agent decided" into data you can query and learn from. For example, when a tutor agent decides whether to let a learner skip a prerequisite:

```cypher
// Record the decision, what it was based on, and (later) the outcome
MATCH (l:Learner {name: 'Rudo'}), (c:Course {code: 'DL301'})
CREATE (d:Decision {id: 'D-118', kind: 'prerequisite waiver', decided: 'approved',
                    reason: 'ML201 completed at 100% and strong maths results', at: datetime()})
CREATE (d)-[:ABOUT_LEARNER]->(l), (d)-[:ABOUT_COURSE]->(c);

// Before the next similar decision, the agent looks up precedent and outcomes
MATCH (past:Decision {kind: 'prerequisite waiver'})-[:ABOUT_COURSE]->(:Course {code: 'DL301'})
OPTIONAL MATCH (past)-[:RESULTED_IN]->(o:Outcome)
RETURN past.decided, past.reason, o.summary
ORDER BY past.at DESC
LIMIT 5;
```

The agent then reasons with **knowledge** (the ontology says DL301 requires ML201), **history** (what this learner asked for) and **precedent** (how similar waivers turned out), instead of guessing.

```quiz
- q: "Why give an LLM your ontology before it extracts facts from documents?"
  options: ["It makes the model faster", "It limits the entity and relationship types, so the graph stays consistent", "Ontologies replace embeddings", "It is required by Neo4j"]
  answer: 1
- q: "A user asks about 'neural networks'. Your courses only say 'Deep Learning'. What closes the gap?"
  options: ["A bigger LLM", "Synonyms (altLabels) in the taxonomy, used to ground the question", "Deleting the course", "A cycle check"]
  answer: 1
- q: "What does a context graph add on top of a knowledge graph?"
  options: ["Embeddings only", "Conversation history and decision traces", "A second database", "RDF"]
  answer: 1
```

# Cheat Sheet, Mistakes and Interview Questions {#ontology-cheatsheet}

## The one-page summary

| | Taxonomy | Ontology | Knowledge graph |
|---|---|---|---|
| In one word | Tree | Rules | Facts |
| Question it answers | Where does this belong? | What is this, and how may it connect? | What is actually true about these things? |
| Core relationship | `BROADER` / `skos:broader` | `SUBCLASS_OF`, domain, range | Any typed relationship |
| Standards | SKOS | RDFS, OWL, SHACL | Property graph (GQL/Cypher) or RDF (SPARQL) |
| Typical use | Navigation, faceted search, tagging, synonyms | Validation, inference, data exchange, LLM extraction schemas | Recommendations, fraud, search, GraphRAG, agent memory |
| Example | Computing › AI › Machine learning | A Learner is a Person; only Teachers teach | Rudo completed ML201 in 2026 |

## Cypher patterns to remember

| Task | Pattern |
|---|---|
| Everything under X, including X | `(c)-[:BROADER*0..]->(:Concept {name: X})` |
| Top of the tree | `WHERE NOT (c)-[:BROADER]->()` |
| Leaves | `WHERE NOT ()-[:BROADER]->(c)` |
| Data tagged anywhere under X | `(item)-[:ABOUT]->(:Concept)-[:BROADER*0..]->(:Concept {name: X})` |
| All subclasses of a class | `(c:Class)-[:SUBCLASS_OF*0..]->(:Class {name: X})` |
| Transitive closure | `(a)-[:REQUIRES*]->(b)` with `DISTINCT` |
| Cycle check | `MATCH (c)-[:BROADER*1..]->(c)` |
| Mark inferred facts | `MERGE ... ON CREATE SET r.inferred = true, r.rule = '...'` |

## Common mistakes

1. **Building a full ontology before the first query.** Start with one use case; add structure when a question needs it.
2. **Mixing topic trees and type trees.** "Machine learning" (a topic) and "Learner" (a type of thing) belong in different hierarchies.
3. **Tagging at every level.** Tag the most specific concept and let the taxonomy answer broad questions.
4. **Forgetting `DISTINCT` on hierarchy walks.** Polyhierarchy and transitive paths duplicate rows.
5. **Storing both directions.** Keep `BROADER` only; Cypher can walk it backwards.
6. **Expecting OWL to flag missing or wrong data.** OWL infers; validate with SHACL or Cypher checks.
7. **Mixing stated and inferred facts with no marker.** You will not be able to rebuild or audit them.
8. **Letting an LLM extract "everything".** Constrain extraction with the ontology, then check the results.

## Interview questions, with short answers

- **What is the difference between a taxonomy and an ontology?** A taxonomy classifies things into a hierarchy. An ontology defines a domain's types, the relationships between them and the rules, so it supports inference and validation. A taxonomy can be part of an ontology.
- **Is a knowledge graph the same as an ontology?** No. An ontology is one kind of organising principle; a knowledge graph combines organising principles with real instance data.
- **Do you need RDF to have an ontology?** No. Labels, relationships and properties in a property graph can carry it. Use RDF and neosemantics when you must exchange data using W3C standards.
- **When would you choose RDF over a property graph?** When data exchange between organisations, or reuse of a published ontology such as SNOMED CT or FIBO, is the main goal. For applications, analytics and GraphRAG a property graph is usually simpler and faster.
- **What is the open-world assumption?** Missing facts are unknown rather than false. OWL reasoners use it; databases and SHACL validation use the closed world.
- **How do ontologies help LLM applications?** They give extraction a fixed schema, ground user questions in known concepts, let you validate generated facts, and make answers explainable through paths.
- **Infer at query time or materialise?** Query time when rules change often or data is small; materialise when reads dominate and speed matters, and mark materialised facts so they can be rebuilt.

```quiz
- q: "Which is the best first step for a new knowledge graph project?"
  options: ["Write a complete OWL ontology", "Pick one use case and the questions it must answer", "Import every table you have", "Choose SPARQL"]
  answer: 1
- q: "A query walking a polyhierarchy returns the same course twice. The simplest fix is..."
  options: ["Delete one parent", "Use DISTINCT (or aggregate with count(DISTINCT ...))", "Switch to RDF", "Use *1.. instead of *0.."]
  answer: 1
- q: "Which pairing is correct?"
  options: ["OWL validates, SHACL infers", "OWL infers, SHACL validates", "Both only validate", "Both only infer"]
  answer: 1
- q: "Where should Global AI Academy's 'Beginner / Intermediate / Advanced' live?"
  options: ["As children of each subject in the taxonomy", "As a separate facet (a property or its own small taxonomy)", "As OWL classes of Course only", "Nowhere"]
  answer: 1
  explain: "Level is a different kind of category from topic. Mixing them breaks the 'is a kind of' test."
```

**Further reading (Neo4j):** [Taxonomy vs. ontology vs. knowledge graph](https://neo4j.com/blog/knowledge-graph/taxonomy-vs-ontology-vs-knowledge-graph/) · [RDF vs. property graphs](https://neo4j.com/blog/knowledge-graph/rdf-vs-property-graphs-knowledge-graphs/) · [Context graph vs. knowledge graph](https://neo4j.com/blog/agentic-ai/context-graph-vs-knowledge-graph/) · [neosemantics](https://neo4j.com/labs/neosemantics/).

# Neo4j as the Knowledge Layer for AI {#knowledge-layer}

Large language models are fluent but forgetful and sometimes wrong. They know nothing about **your** data, cannot see how facts connect, and forget each conversation. Neo4j positions the graph as a **knowledge layer** under AI systems: a shared, explainable store of facts and relationships that models and agents read from and write to.

```sketch
title: The graph as the knowledge layer
caption: Apps and agents ask questions; the graph supplies connected, explainable context; the LLM writes the answer.
cellW: 190
cellH: 120
nodes:
  - id: user
    label: User
    col: 0
    row: 1
    shape: person
  - id: agent
    label: Agent / app
    sub: plans, calls tools
    col: 1
    row: 1
    shape: round
    tone: sky
  - id: llm
    label: LLM
    sub: reasons, writes
    col: 2
    row: 0
    shape: round
    tone: gold
  - id: retr
    label: Retrievers
    sub: vector + Cypher
    col: 2
    row: 2
    shape: round
    tone: grape
  - id: kg
    label: Neo4j graph
    sub: facts · memory · lineage
    col: 3.2
    row: 1
    shape: db
    tone: teal
    w: 1.1
  - id: src
    label: Documents, DBs, APIs
    col: 3.2
    row: 2.4
    shape: doc
edges:
  - from: user
    to: agent
    label: question
  - from: agent
    to: llm
    label: prompt + context
  - from: agent
    to: retr
    label: tool call
  - from: retr
    to: kg
    label: query
  - from: kg
    to: retr
    label: subgraph
    bend: 18
  - from: src
    to: kg
    label: extract & load
  - from: agent
    to: kg
    label: write memory
    dashed: true
    bend: -40
```

## Four ways AI systems use Neo4j

| Pattern | What the graph stores | What it enables |
|---|---|---|
| **GraphRAG** | Chunks with embeddings, linked to the entities they mention and to each other | Answers that combine semantic search with multi-hop facts, with citations |
| **Agent memory** | Conversations (short-term), facts and preferences (long-term), reasoning steps and tool calls | Agents that remember users across sessions and can be audited |
| **Context graphs** | The knowledge graph plus conversation history and **decision traces** (what was decided, why, and how it turned out) | Context engineering: give an agent exactly the relevant slice, with precedent (see Level 4 of the ontologies lessons) |
| **Tools via MCP** | Any graph | Agents query the graph through a standard Model Context Protocol server |

## Retrieval patterns you'll build in the GraphRAG track

1. **Vector retriever**: embed the question, find the nearest chunks with the vector index.
2. **Vector + graph traversal**: start from those chunks, then follow `MENTIONS`, `NEXT`, `PART_OF` to pull in related entities and neighbouring text.
3. **Text2Cypher**: an LLM translates the question into Cypher against your schema (powerful, but must be validated and run read-only).
4. **Cypher templates**: experts write vetted, parameterised queries; the agent only fills in the parameters. Safer and more predictable.

```cypher run title="Vector search, then expand through the graph"
// dataset: kg
// 1) semantic search over chunk embeddings
MATCH (c:Chunk)
WITH c, vector.similarity.cosine(c.embedding, [0.6, 0.7, 0.0, 0.1]) AS score
ORDER BY score DESC
LIMIT 2
// 2) graph expansion: what do those chunks mention, and how are those things related?
MATCH (c)-[:MENTIONS]->(e:Entity)
OPTIONAL MATCH (e)-[r:RELATED_TO]->(other:Entity)
RETURN c.id, round(score, 3) AS score, e.name, r.how, other.name
```

In real Neo4j you would use the vector index directly:

```cypher
CALL db.index.vector.queryNodes('chunk_embedding', 5, $questionEmbedding)
YIELD node AS chunk, score
MATCH (chunk)-[:MENTIONS]->(e:Entity)
RETURN chunk.text, score, collect(e.name) AS entities
```

## Agent memory as a graph

```cypher run title="Everything the tutor agent should know about Rudo"
// dataset: memory
MATCH (u:User {name: 'Rudo'})
OPTIONAL MATCH (u)-[:PREFERS]->(p:Preference)
OPTIONAL MATCH (u)-[k:KNOWS_FACT]->(f:Fact)
RETURN collect(DISTINCT p.key + ' = ' + p.value) AS preferences,
       collect(DISTINCT f.text) AS facts
```

The **Graph Lab** has full work placements for a GraphRAG engineer and a memory engineer.

```quiz
- q: Which retrieval pattern lets domain experts control exactly which queries an agent can run?
  options: ["Text2Cypher", "Cypher templates with parameters", "Pure vector search", "Full-text search"]
  answer: 1
- q: What does graph expansion add to vector search?
  options: ["Faster embeddings", "Connected facts (entities, neighbours, documents) that similarity alone would miss", "Lower cost per token", "Nothing"]
  answer: 1
- q: Which kind of agent memory stores the steps and tool calls an agent made?
  options: ["Short-term", "Long-term", "Reasoning memory", "Cache"]
  answer: 2
```

# Neo4j from Code, Aura and MCP {#drivers}

## Run Neo4j

| Option | Good for |
|---|---|
| **Neo4j AuraDB Free** (cloud) | Learning and prototypes, nothing to install |
| **Neo4j Desktop** | Local development with a GUI |
| **Docker** `docker run -p 7474:7474 -p 7687:7687 -e NEO4J_AUTH=neo4j/your-password neo4j:latest` | Repeatable local and CI setups |

Browser UI: `http://localhost:7474`. Applications connect with the **Bolt** protocol on port 7687 (`neo4j://` or `neo4j+s://` for encrypted cloud connections).

## The official Python driver

```python
# pip install neo4j
import os
from neo4j import GraphDatabase

URI = os.environ["NEO4J_URI"]            # e.g. neo4j+s://xxxx.databases.neo4j.io
AUTH = (os.environ["NEO4J_USERNAME"], os.environ["NEO4J_PASSWORD"])

with GraphDatabase.driver(URI, auth=AUTH) as driver:
    driver.verify_connectivity()

    # Reads: always pass values as parameters, never with f-strings
    records, summary, keys = driver.execute_query(
        "MATCH (s:Student {city: $city})-[:ENROLLED_IN]->(c:Course) "
        "RETURN s.name AS name, collect(c.title) AS courses",
        city="Harare",
        database_="neo4j",
        routing_="r",                    # send to a read replica in a cluster
    )
    for r in records:
        print(r["name"], r["courses"])

    # Bulk writes: one query, many rows, with UNWIND
    rows = [{"email": "a@x.zw", "name": "Ana"}, {"email": "b@x.zw", "name": "Ben"}]
    driver.execute_query(
        "UNWIND $rows AS row MERGE (s:Student {email: row.email}) SET s.name = row.name",
        rows=rows, database_="neo4j",
    )
```

> **Security.** Store credentials in environment variables or a secret manager. Give applications a database user with only the permissions they need, and give AI agents **read-only** access unless writing is the point.

## Neo4j for AI developers

| Tool | Use |
|---|---|
| **neo4j-graphrag** (Python) | Official GraphRAG package: `VectorRetriever`, `VectorCypherRetriever`, `Text2CypherRetriever`, a `GraphRAG` pipeline and a knowledge-graph builder that extracts entities from documents |
| **LangChain / LlamaIndex integrations** | Neo4j vector stores, graph stores and Cypher chains inside those frameworks |
| **Neo4j MCP servers** | Give any MCP-capable agent (Claude, IDE agents, your own) tools to read the schema and run Cypher |
| **Aura Agents** | Build and host agents on top of an Aura database with no-code configuration |

A typical MCP client configuration for the Cypher server looks like this:

```json
{
  "mcpServers": {
    "neo4j": {
      "command": "uvx",
      "args": ["mcp-neo4j-cypher"],
      "env": {
        "NEO4J_URI": "neo4j://localhost:7687",
        "NEO4J_USERNAME": "neo4j",
        "NEO4J_PASSWORD": "use-a-secret-not-this",
        "NEO4J_READ_ONLY": "true"
      }
    }
  }
}
```

The agent then gets tools such as *get schema*, *read Cypher* and (if allowed) *write Cypher*. The **MCP & Agent Protocols** track shows how such servers are built.

```quiz
- q: Which protocol and port do applications use to talk to Neo4j by default?
  options: ["HTTP 80", "Bolt 7687", "gRPC 50051", "SQL 5432"]
  answer: 1
- q: What is the safest default permission for an AI agent connected to your graph?
  options: ["Admin", "Read-only, with write tools only when needed", "No authentication", "Write-only"]
  answer: 1
- q: Why use UNWIND $rows in a bulk write from Python?
  options: ["It sorts the rows", "One round trip and one query plan for many rows instead of one query per row", "It is required for MERGE", "It encrypts the data"]
  answer: 1
```

# Case Study: Uncovering a Fraud Ring {#fraud-case}

You're the analyst at MoneyLink, a (fictional) mobile-money company. Account `ML-1003` was flagged for moving money it could not explain. Your job: find out who else is involved. Work through the steps; each builds on the last.

```sketch
title: How fraud rings show up in a graph
caption: Synthetic identities share phones and devices; money cycles between their accounts to disguise its origin.
cellW: 165
cellH: 110
nodes:
  - id: b
    label: Blessing
    col: 0
    row: 0
    shape: circle
    tone: teal
  - id: t
    label: Tapiwa
    col: 0
    row: 1.3
    shape: circle
    tone: teal
  - id: p
    label: Precious
    col: 0
    row: 2.6
    shape: circle
    tone: teal
  - id: ph
    label: Shared phone
    col: 1.3
    row: 1.3
    shape: circle
    tone: rose
    w: 0.75
    h: 0.95
  - id: a2
    label: ML-1002
    col: 2.6
    row: 0
    shape: round
    tone: gold
  - id: a3
    label: ML-1003
    col: 3.6
    row: 1.3
    shape: round
    tone: rose
  - id: a4
    label: ML-1004
    col: 2.6
    row: 2.6
    shape: round
    tone: gold
edges:
  - from: b
    to: ph
  - from: t
    to: ph
  - from: p
    to: ph
  - from: a2
    to: a3
    label: "$480"
  - from: a3
    to: a4
    label: "$470"
  - from: a4
    to: a2
    label: "$460"
```

**Step 1.** Who owns the flagged account, and what identifiers do they use?

```cypher run title="Step 1: start from the evidence"
// dataset: fraud
MATCH (a:Account {flagged: true})<-[:OWNS]-(p:Person)
OPTIONAL MATCH (p)-[:USES_PHONE|USES_DEVICE]->(id)
RETURN p.name, a.number, labels(id)[0] AS kind, coalesce(id.number, id.imei) AS identifier
```

**Step 2.** Who else shares those identifiers?

```cypher run title="Step 2: one hop out through shared identifiers"
// dataset: fraud
MATCH (:Account {flagged: true})<-[:OWNS]-(suspect:Person)-[:USES_PHONE|USES_DEVICE]->(id)<-[:USES_PHONE|USES_DEVICE]-(other:Person)
RETURN DISTINCT other.name, other.joined, labels(id)[0] AS via
ORDER BY other.name
```

**Step 3.** Follow the money in a cycle.

```cypher
// Real Neo4j: list comprehension and reduce()
MATCH p = (a:Account)-[:SENT*2..4]->(a)
WITH DISTINCT [n IN nodes(p) | n.number] AS loop, reduce(t = 0, r IN relationships(p) | t + r.amount) AS moved
RETURN loop, moved
```

That query uses two Cypher features our practice graph does not support: list comprehensions and `reduce`. Real Neo4j runs it fine. Here is the equivalent in our sandbox:

```cypher run title="Step 3 (sandbox version)"
// dataset: fraud
MATCH p = (a:Account)-[:SENT*3]->(a)
UNWIND relationships(p) AS t
WITH DISTINCT t
RETURN count(t) AS transfers, sum(t.amount) AS moved
```

**Step 4.** Put it together: the people who share identifiers **and** own accounts on the cycle are your ring.

````challenge
id: neo4j-fraud-ring
title: Name the ring
difficulty: hard
lang: cypher
prompt: |
  Return the **names** of every person who owns an account that sits on a **3-step money cycle** (`(a)-[:SENT*3]->(a)`), together with the **number of other people** they share any phone or device with. Sort by name.

  Output two columns, e.g. `Name | 2`.
starter: |
  // dataset: fraud
  MATCH (a:Account)-[:SENT*3]->(a)
  RETURN DISTINCT a.number
expectedOutput: |
  Blessing Sithole | 3
  Precious Zhou | 2
  Tapiwa Gora | 3
````

**Step 5.** In production you would now flag the accounts, open a case, and keep watching: run community detection nightly, alert when a new account joins an existing ring, and feed graph features (shared-device count, PageRank in the money graph) into your fraud model.

```quiz
- q: Why are shared phones and devices strong fraud signals?
  options: ["Phones are expensive", "Real customers rarely share identifiers, while synthetic identities controlled by one person often do", "Devices store money", "Regulators require it"]
  answer: 1
- q: Which pattern finds money returning to its starting account in exactly three transfers?
  options: ["(a)-[:SENT*3]->(b)", "(a)-[:SENT*3]->(a)", "(a)<-[:SENT]-(a)", "(a)-[:SENT]->(a)"]
  answer: 1
```

# Next Steps {#next}

You can now model connected data, query it with Cypher, find paths and cycles, run graph algorithms and connect a graph to AI systems.

## Practise like it's your job

Open the **[Graph Lab](/lab)**. Each placement is a fictional company with a manager and a queue of tickets checked against live data:

| Placement | You will |
|---|---|
| Skuru Learning: junior data analyst | Answer course questions, recommend courses, enrol learners |
| ZimFresh: supply-chain analyst | Trace stock-outs, find cheapest suppliers and single points of failure |
| MoneyLink: fraud analyst | Uncover and flag a fraud ring |
| City Transit Lab: route planner | Shortest paths, journey times, coverage gaps |
| GraphRAG engineer | Vector search, graph expansion and multi-hop answers |
| Memory engineer | Agent memory reads and idempotent writes |

## Keep learning

- **GraphRAG & Agentic RAG** track: build full retrieval pipelines on top of Neo4j.
- **MCP & Agent Protocols** track: give agents tools, including your graph.
- **Neo4j GraphAcademy** (graphacademy.neo4j.com): free official courses and the **Neo4j Certified Professional** exam, a good CV signal once you've finished this track.
- Create a free **AuraDB** instance and rebuild one of our practice datasets with `CREATE` and `MERGE`.

```exam
- q: Which Cypher clause starts a new stage and lets you filter on aggregates?
  options: ["RETURN", "WITH", "UNWIND", "CALL"]
  answer: 1
- q: Which statement about relationships in Neo4j is true?
  options: ["They have no direction", "They have exactly one type and one direction, and can be queried either way", "They cannot have properties", "They can connect to other relationships"]
  answer: 1
- q: Which index do you need for semantic search over embeddings?
  options: ["Range index", "Full-text index", "Vector index", "Lookup index"]
  answer: 2
- q: You MERGE a relationship between two existing nodes. What should you do first?
  options: ["CREATE both nodes again", "MATCH or MERGE each node on its unique key, then MERGE the relationship between the variables", "DELETE the old relationship", "Nothing; MERGE the whole pattern"]
  answer: 1
- q: Which GDS algorithm family finds tightly knit groups?
  options: ["Centrality", "Community detection", "Path finding", "Embeddings"]
  answer: 1
- q: What does PROFILE show that EXPLAIN does not?
  options: ["The query text", "Actual rows and db hits from running the query", "The schema", "Index names"]
  answer: 1
- q: Why should AI agents usually get read-only graph access?
  options: ["Writes are slow", "To limit damage from mistakes or prompt injection", "Agents cannot write Cypher", "Neo4j forbids it"]
  answer: 1
- q: What does shortestPath((a)-[:ROUTE*]->(b)) return?
  options: ["The path with the lowest total minutes", "A path with the fewest ROUTE relationships", "All paths", "The longest path"]
  answer: 1
```
