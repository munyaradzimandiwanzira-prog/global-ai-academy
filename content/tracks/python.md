---
id: python
title: Python
short: PYTHON
category: languages
level: beginner
language: python
color: "#3776AB"
icon: "🐍"
order: 20
summary: The language of AI, data science and automation — and the best first language. From your first print() to classes, files, CSV and SQLite data, regular expressions, testing, command-line tools and web APIs, with two real projects.
tags: [python, programming, beginner, ai, data, automation]
---

# Python Introduction {#intro}

**Python** is a popular programming language created by Guido van Rossum and first released in 1991. Today it is one of the most used languages in the world.

```sketch
title: "How Python runs your program"
caption: "You save instructions in a .py file. The Python interpreter reads it top to bottom, turns each line into bytecode and runs it straight away."
cellW: 190
nodes:
  - id: file
    label: "hello.py"
    col: 0
    row: 0
    shape: doc
    tone: sky
    sub: "your code"
  - id: py
    label: "Python interpreter"
    col: 1.5
    row: 0
    shape: round
    tone: gold
    sub: "reads line by line"
  - id: byte
    label: "Bytecode"
    col: 3
    row: 0
    shape: box
    sub: "simple steps"
  - id: out
    label: "Output"
    col: 3
    row: 1.3
    shape: pill
    tone: teal
    sub: "Mhoro, Rudo!"
edges:
  - from: file
    to: py
    label: "python hello.py"
  - from: py
    to: byte
  - from: byte
    to: out
    label: "runs"
```


Python is used for:

- **Artificial intelligence and machine learning** — almost every AI library (PyTorch, scikit-learn, LangChain, Hugging Face) is Python first.
- **Data science** — cleaning, analysing and charting data with pandas and matplotlib.
- **Web development** — server-side apps with Django, Flask and FastAPI.
- **Automation** — scripts that rename files, fill spreadsheets or send reports.
- **Science and engineering** — from physics simulations to Raspberry Pi robots.

## Why Python?

- It reads almost like English, so beginners learn it quickly.
- Programs are short: you write fewer lines than in Java or C++.
- It runs on Windows, macOS, Linux and even phones and microcontrollers.
- It has a huge community and free libraries for nearly everything.

```python run title="Your first Python program"
print("Mhoro! Python is ready.")
print("2 + 3 =", 2 + 3)
```

## Python syntax compared to other languages

Python uses **new lines** to finish a command, where many languages use semicolons. It uses **indentation** (spaces at the start of a line) to group code, where other languages use curly brackets `{ }`.

```python run title="Indentation groups code"
temperature = 31
if temperature > 30:
    print("It's hot in Harare today!")
    print("Drink some water.")
print("This line always runs.")
```

> We use **Python 3** throughout. Python 2 is old and no longer supported.

```quiz
- q: Which of these is Python widely used for?
  options: ["Only video games", "AI, data science, web and automation", "Only phone apps", "Only spreadsheets"]
  answer: 1
- q: How does Python group lines of code together?
  options: ["Curly brackets", "Indentation", "Semicolons", "Capital letters"]
  answer: 1
```

# Get Started {#get-started}

You can run Python in three ways.

## 1. Right here in the browser

Every example on this site runs Python in your browser. This is the quickest way to practise — perfect on a phone or a shared computer.

## 2. Install Python on your computer

1. Go to **python.org/downloads** and download Python 3 for your computer.
2. **Windows:** tick **"Add python.exe to PATH"** on the first installer screen, then click Install.
3. Open a terminal (Command Prompt / PowerShell on Windows, Terminal on Mac/Linux) and type:

```bash
python --version
```

On macOS and Linux the command may be `python3 --version`. You should see something like `Python 3.12.4`.

## 3. Write a .py file in VS Code

1. Install **Visual Studio Code** and the **Python** extension (see our [VS Code track](/learn/vscode)).
2. Create a file called `hello.py`:

```python
print("Hello from my computer!")
```

3. Run it from the terminal:

```bash
python hello.py
```

## The Python shell (REPL)

Type `python` (or `python3`) on its own to open an interactive shell. Each line runs immediately — handy for quick experiments:

```text
>>> 7 * 6
42
>>> "Zim" + "babwe"
'Zimbabwe'
>>> exit()
```

```exercise
prompt: Complete the command that runs a Python file called hello.py from the terminal.
lang: bash
code: |
  ___ hello.py
answers: [[python, python3, py]]
```

# Python Syntax {#syntax}

## Indentation

Indentation is the space at the start of a line. In Python it is **required**, not just for looks. Use 4 spaces (VS Code does this when you press Tab).

```python run title="Correct indentation"
if 5 > 2:
    print("Five is greater than two!")
```

If you forget it, Python stops with an `IndentationError`:

```python run title="Try it: this has an error"
if 5 > 2:
print("Five is greater than two!")
```

## Comments

Comments start with `#`. Python ignores them — they are notes for humans.

```python run
# This program greets a learner
print("Welcome!")  # comments can go at the end of a line too

"""
Text in triple quotes that isn't assigned to anything
also works as a multi-line comment.
"""
```

## Case sensitivity

Python is **case-sensitive**: `print`, `Print` and `PRINT` are three different words, and only `print` exists.

```exercise
prompt: Insert the missing character to turn the first line into a comment.
code: |
  ___ This is a comment
  print("Hello")
answers: ["#"]
```

```quiz
- q: Which symbol starts a comment in Python?
  options: ["//", "#", "<!--", "--"]
  answer: 1
- q: What happens if the body of an if statement is not indented?
  options: ["It runs normally", "Python raises an IndentationError", "It is skipped", "It prints a warning only"]
  answer: 1
```

# Variables {#variables}

A **variable** is a name that stores a value. You create one the moment you assign to it with `=`.

```sketch
title: "A variable is a name tag on a value"
caption: "The name points at a value stored in memory. Assigning again moves the tag to a new value; the old value is cleaned up when nothing points at it."
cellW: 190
cellH: 100
nodes:
  - id: price
    label: "price"
    col: 0
    row: 0.6
    shape: note
    tone: gold
  - id: v1
    label: "8.50"
    col: 1.6
    row: 0
    shape: circle
    tone: sky
    sub: "before"
  - id: v3
    label: "9.20"
    col: 1.6
    row: 1.2
    shape: circle
    tone: grape
    sub: "after price = 9.20"
  - id: city
    label: "city"
    col: 0
    row: 2.4
    shape: note
    tone: gold
  - id: v2
    label: "\"Harare\""
    col: 1.6
    row: 2.4
    shape: round
    tone: teal
    sub: "str"
edges:
  - from: price
    to: v1
    label: "was"
    dashed: true
  - from: price
    to: v3
    label: "now"
  - from: city
    to: v2
```


```python run
learner = "Tendai"
age = 17
height_m = 1.72
print(learner, age, height_m)
```

## Variables can change

```python run
bundle_mb = 500
print("Data left:", bundle_mb)
bundle_mb = bundle_mb - 120
print("After watching a video:", bundle_mb)
```

## Naming rules

- Must start with a letter or underscore: `name`, `_count`.
- Can contain letters, numbers and underscores: `score2`, `total_price`.
- Cannot start with a number (`2score` is invalid) or contain spaces or hyphens.
- Are case-sensitive: `age`, `Age` and `AGE` are different variables.

Python programmers use **snake_case**: lowercase words joined by underscores, like `exam_score`.

## Many values at once

```python run
province, capital = "Manicaland", "Mutare"
x = y = z = 0
print(province, capital, x, y, z)
```

## Casting and checking type

```python run
a = str(3)    # '3'
b = int("42") # 42
c = float(7)  # 7.0
print(a, b, c)
print(type(a), type(b), type(c))
```

```exercise
prompt: Create a variable called city and give it the value "Gweru".
code: |
  ___ = "Gweru"
  print(city)
answers: [city]
```

````challenge
id: py-variables-swap
title: Swap the values
difficulty: easy
prompt: |
  The variables `morning` and `evening` hold the wrong shifts. **Swap their values** so that `morning` becomes `"Tafadzwa"` and `evening` becomes `"Rumbi"`.

  Python has a neat one-line way to swap — but any correct way is fine.
starter: |
  morning = "Rumbi"
  evening = "Tafadzwa"

  # swap them here

  print("Morning shift:", morning)
  print("Evening shift:", evening)
tests: |
  assert morning == "Tafadzwa", f"morning should be 'Tafadzwa' but it is {morning!r}"
  assert evening == "Rumbi", f"evening should be 'Rumbi' but it is {evening!r}"
````

# Data Types {#data-types}

Every value in Python has a **type**. The type decides what you can do with it.

```sketch
title: "Python's built-in types"
caption: "Every value has a type. Numbers and text hold one value; collections hold many. type(x) tells you which one you have."
cellW: 205
nodes:
  - id: val
    label: "A value"
    col: 1.5
    row: 0
    shape: round
    tone: gold
  - id: num
    label: "Numbers"
    col: 0
    row: 1.2
    shape: round
    tone: sky
    sub: "int 5 · float 8.5"
  - id: txt
    label: "Text"
    col: 1
    row: 1.2
    shape: round
    tone: teal
    sub: "str \"maize\""
  - id: bool
    label: "Yes / no"
    col: 2
    row: 1.2
    shape: round
    tone: rose
    sub: "bool True"
  - id: col
    label: "Collections"
    col: 3
    row: 1.2
    shape: round
    tone: grape
    sub: "list · tuple · set · dict"
  - id: none
    label: "Nothing"
    col: 1.5
    row: 2.4
    shape: pill
    sub: "None"
edges:
  - from: val
    to: num
  - from: val
    to: txt
  - from: val
    to: bool
  - from: val
    to: col
  - from: val
    to: none
    dashed: true
```


| Category | Types | Example |
|---|---|---|
| Text | `str` | `"Bulawayo"` |
| Numbers | `int`, `float`, `complex` | `42`, `3.14`, `2j` |
| Sequences | `list`, `tuple`, `range` | `[1, 2]`, `(1, 2)`, `range(5)` |
| Mapping | `dict` | `{"name": "Rudo"}` |
| Sets | `set`, `frozenset` | `{"a", "b"}` |
| Boolean | `bool` | `True`, `False` |
| None | `NoneType` | `None` |

```python run title="Check the type of anything"
values = ["Kariba", 1959, 5.5, True, None, [1, 2, 3], {"lake": "Kariba"}]
for v in values:
    print(repr(v), "->", type(v).__name__)
```

`None` means "no value yet" — for example, an exam score before the exam is marked.

```quiz
- q: What is the type of `3.0`?
  options: ["int", "float", "str", "bool"]
  answer: 1
- q: What type is `"25"` (with quotes)?
  options: ["int", "float", "str", "bool"]
  answer: 2
  explain: Anything in quotes is a string, even if it looks like a number.
```

# Numbers and Math {#numbers}

Python has three number types: `int` (whole numbers), `float` (decimals) and `complex`.

```python run
students = 40          # int
fee = 35.50            # float
print(students * fee)  # total fees
```

## Arithmetic operators

| Operator | Meaning | Example | Result |
|---|---|---|---|
| `+` | add | `7 + 2` | `9` |
| `-` | subtract | `7 - 2` | `5` |
| `*` | multiply | `7 * 2` | `14` |
| `/` | divide | `7 / 2` | `3.5` |
| `//` | floor divide | `7 // 2` | `3` |
| `%` | remainder (modulus) | `7 % 2` | `1` |
| `**` | power | `7 ** 2` | `49` |

```python run title="Sharing sweets"
sweets = 23
children = 5
print("Each child gets", sweets // children)
print("Left over:", sweets % children)
```

## Rounding and the math module

```python run
import math
price = 12.4567
print(round(price, 2))
print(math.sqrt(144))
print(math.pi)
print(math.ceil(4.1), math.floor(4.9))
```

## Random numbers

```python run
import random
print("Dice roll:", random.randint(1, 6))
print("Lucky learner:", random.choice(["Chipo", "Sipho", "Nyasha", "Thabo"]))
```

```exercise
prompt: Use the operator that gives the remainder of 10 divided by 3.
code: |
  print(10 ___ 3)
answers: ["%"]
```

````challenge
id: py-numbers-change
title: Kombi fare change
difficulty: easy
prompt: |
  A kombi fare is **$1**. Write a function `change(paid, passengers)` that returns how much change the conductor must give back.

  Examples:
  - `change(5, 3)` → `2`
  - `change(10, 10)` → `0`
starter: |
  def change(paid, passengers):
      # your code here
      pass

  print(change(5, 3))
tests: |
  assert change(5, 3) == 2, "change(5, 3) should be 2"
  assert change(10, 10) == 0, "change(10, 10) should be 0"
  assert change(20, 7) == 13, "change(20, 7) should be 13"
````

# Strings {#strings}

A **string** is text inside single `'...'` or double `"..."` quotes.

```python run
school = "Prince Edward"
motto = 'Learn by doing'
poem = """Many lines
of text
are fine too."""
print(school, "-", motto)
print(poem)
```

## Strings are sequences

You can get characters by **index** (counting from 0) and **slice** a part:

```python run
word = "Zimbabwe"
print(word[0])     # Z
print(word[-1])    # e  (negative counts from the end)
print(word[0:3])   # Zim
print(len(word))   # 8
```

## Useful string methods

```python run
name = "  tatenda moyo  "
print(name.strip())            # remove spaces at the ends
print(name.strip().title())    # Tatenda Moyo
print(name.upper())
print("moyo" in name)          # True
print("Harare,Bulawayo,Mutare".split(","))
print("Mbare".replace("M", "B"))
```

## f-strings: putting values into text

The easiest way to build text from variables is an **f-string** — put `f` before the quotes and variables in `{ }`:

```python run
name = "Nyasha"
score = 87.456
print(f"{name} scored {score:.1f}% in the mock exam")
print(f"Next year {name} will be {16 + 1}")
```

## Escape characters

Use a backslash for special characters: `\n` new line, `\t` tab, `\"` a quote.

```python run
print("Line one\nLine two")
print("She said \"Mhoro!\"")
```

```exercise
prompt: Complete the f-string so it prints "Hello, Rudo".
code: |
  name = "Rudo"
  print(___"Hello, {name}")
answers: [f]
```

````challenge
id: py-strings-initials
title: Make initials
difficulty: easy
prompt: |
  Write a function `initials(full_name)` that returns the initials of a name in **capital letters, separated by dots**, ending with a dot.

  - `initials("tendai moyo")` → `"T.M."`
  - `initials("Nokuthula Grace Khumalo")` → `"N.G.K."`
starter: |
  def initials(full_name):
      # Hint: split the name into words, then take the first letter of each
      pass

  print(initials("tendai moyo"))
tests: |
  assert initials("tendai moyo") == "T.M.", f"Expected 'T.M.' but got {initials('tendai moyo')!r}"
  assert initials("Nokuthula Grace Khumalo") == "N.G.K."
  assert initials("farai") == "F."
````

# Booleans and Comparisons {#booleans}

A **boolean** is either `True` or `False`. Comparisons produce booleans.

```python run
print(10 > 9)
print(10 == 9)
print("harare" == "Harare")
```

| Operator | Meaning |
|---|---|
| `==` | equal to |
| `!=` | not equal to |
| `>` / `<` | greater / less than |
| `>=` / `<=` | greater / less than or equal |

## Combining conditions

Use `and`, `or` and `not`:

```python run
age = 16
has_id = True
print(age >= 16 and has_id)   # both must be True
print(age < 13 or has_id)     # at least one True
print(not has_id)
```

## Truthy and falsy

Empty values count as `False`: `0`, `""`, `[]`, `{}` and `None`. Everything else counts as `True`.

```python run
print(bool(0), bool(""), bool([]), bool(None))
print(bool(5), bool("hi"), bool([0]))
```

```quiz
- q: What does `5 != 5` give?
  options: ["True", "False", "5", "Error"]
  answer: 1
- q: Which value is falsy?
  options: ['"0"', "[0]", '""', "1"]
  answer: 2
  explain: An empty string is falsy. "0" is a non-empty string, so it is truthy.
```

# Lists {#lists}

A **list** stores many values in order. Lists use square brackets and can be changed.

```sketch
title: "Every item has two addresses"
caption: "Positions count from 0 at the front and from -1 at the back. Slices like crops[1:3] take a run of items and stop before the end index."
cellW: 170
nodes:
  - id: a
    label: "\"maize\""
    col: 0
    row: 0
    shape: box
    tone: sky
    sub: "[0]  ·  [-4]"
  - id: b
    label: "\"beans\""
    col: 1
    row: 0
    shape: box
    tone: teal
    sub: "[1]  ·  [-3]"
  - id: c
    label: "\"rice\""
    col: 2
    row: 0
    shape: box
    tone: teal
    sub: "[2]  ·  [-2]"
  - id: d
    label: "\"oil\""
    col: 3
    row: 0
    shape: box
    tone: sky
    sub: "[3]  ·  [-1]"
edges: []
groups:
  - label: "crops[1:3]"
    nodes: [b, c]
    tone: gold
```


```python run
cities = ["Harare", "Bulawayo", "Mutare"]
print(cities)
print(cities[0])
print(len(cities))
```

## Changing lists

```python run
cities = ["Harare", "Bulawayo", "Mutare"]
cities.append("Gweru")          # add to the end
cities.insert(1, "Chitungwiza") # add at position 1
cities.remove("Mutare")         # remove by value
last = cities.pop()             # remove and return the last item
print(cities, "| removed:", last)
cities[0] = "HARARE"            # replace
print(cities)
```

## Looping, sorting and checking

```python run
scores = [72, 45, 88, 91, 60]
scores.sort()
print("Sorted:", scores)
print("Highest:", max(scores), "Lowest:", min(scores))
print("Average:", sum(scores) / len(scores))
print(88 in scores)
for s in scores:
    print("Score:", s)
```

## Slicing

```python run
months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"]
print(months[1:4])  # Feb, Mar, Apr
print(months[:2])   # first two
print(months[-2:])  # last two
```

```exercise
prompt: Add "Kariba" to the end of the list.
code: |
  towns = ["Hwange", "Chinhoyi"]
  towns.___("Kariba")
answers: [append]
```

````challenge
id: py-lists-above-average
title: Above average
difficulty: medium
prompt: |
  Write a function `above_average(marks)` that returns a **new list** with only the marks that are **greater than the average** of the list, in their original order.

  `above_average([50, 70, 90])` → `[90]` (the average is 70)
starter: |
  def above_average(marks):
      pass

  print(above_average([50, 70, 90]))
tests: |
  assert above_average([50, 70, 90]) == [90], f"got {above_average([50, 70, 90])}"
  assert above_average([10, 20, 30, 40]) == [30, 40]
  assert above_average([5, 5, 5]) == [], "When all marks are equal, none is above average"
````

# Tuples and Sets {#tuples-sets}

## Tuples

A **tuple** is like a list but **cannot be changed** after it is created. Use round brackets. Tuples are good for fixed data like coordinates.

```python run
victoria_falls = (-17.9243, 25.8572)   # latitude, longitude
lat, lon = victoria_falls               # unpacking
print(f"Latitude {lat}, longitude {lon}")
```

## Sets

A **set** holds **unique** values with no order. Duplicates disappear automatically.

```python run
visitors = ["Rudo", "Sipho", "Rudo", "Chipo", "Sipho"]
unique = set(visitors)
print(unique, len(unique))

python_class = {"Rudo", "Sipho", "Farai"}
web_class = {"Sipho", "Chipo"}
print("In both:", python_class & web_class)
print("In either:", python_class | web_class)
print("Only Python:", python_class - web_class)
```

```quiz
- q: Which collection cannot be changed after it is created?
  options: ["list", "tuple", "set", "dict"]
  answer: 1
- q: What does `len(set([1, 1, 2, 3, 3]))` return?
  options: ["5", "3", "2", "1"]
  answer: 1
```

# Dictionaries {#dictionaries}

A **dictionary** stores **key: value** pairs — like a contact list where you look up a name to get a number.

```sketch
title: "Look values up by key"
caption: "A dictionary stores pairs. You never search through it: give it a key and it jumps straight to the value. Keys are unique."
cellW: 170
cellH: 100
nodes:
  - id: k1
    label: "\"name\""
    col: 0
    row: 0
    shape: pill
    tone: gold
  - id: k2
    label: "\"city\""
    col: 0
    row: 1
    shape: pill
    tone: gold
  - id: k3
    label: "\"age\""
    col: 0
    row: 2
    shape: pill
    tone: gold
  - id: v1
    label: "\"Rudo\""
    col: 1.6
    row: 0
    shape: box
    tone: sky
  - id: v2
    label: "\"Gweru\""
    col: 1.6
    row: 1
    shape: box
    tone: sky
  - id: v3
    label: "19"
    col: 1.6
    row: 2
    shape: box
    tone: sky
edges:
  - from: k1
    to: v1
  - from: k2
    to: v2
  - from: k3
    to: v3
groups:
  - label: "keys"
    nodes: [k1, k2, k3]
  - label: "values"
    nodes: [v1, v2, v3]
```


```python run
learner = {
    "name": "Thandiwe",
    "age": 15,
    "school": "Mzilikazi High",
    "subjects": ["Maths", "Computer Science"],
}
print(learner["name"])
print(learner.get("phone", "no phone saved"))
```

## Adding, changing and removing

```python run
prices = {"bread": 1.00, "milk": 1.20}
prices["sugar"] = 2.80       # add
prices["bread"] = 1.10       # change
del prices["milk"]           # remove
print(prices)
```

## Looping through a dictionary

```python run
stock = {"Roller meal": 40, "Cooking oil": 12, "Sugar": 0}
for item, qty in stock.items():
    status = "OUT OF STOCK" if qty == 0 else f"{qty} left"
    print(f"{item}: {status}")
```

```exercise
prompt: Get the value stored under the key "capital".
code: |
  country = {"name": "Zimbabwe", "capital": "Harare"}
  print(country[___])
answers: [['"capital"', "'capital'"]]
```

````challenge
id: py-dict-word-count
title: Count the words
difficulty: medium
prompt: |
  Write `word_count(text)` that returns a dictionary counting how many times each word appears. Treat words **case-insensitively** (convert to lowercase).

  `word_count("Shinga shinga Zimbabwe")` → `{"shinga": 2, "zimbabwe": 1}`
starter: |
  def word_count(text):
      counts = {}
      # your code here
      return counts

  print(word_count("Shinga shinga Zimbabwe"))
tests: |
  assert word_count("Shinga shinga Zimbabwe") == {"shinga": 2, "zimbabwe": 1}, f"got {word_count('Shinga shinga Zimbabwe')}"
  assert word_count("a b a c a") == {"a": 3, "b": 1, "c": 1}
  assert word_count("") == {}
````

# If ... Else {#if-else}

Programs make decisions with `if`, `elif` (else if) and `else`.

```sketch
title: "Choosing a path"
caption: "Python checks each condition in order and runs only the first block whose condition is True. else catches everything left over."
cellW: 180
nodes:
  - id: mark
    label: "mark = 64"
    col: 0
    row: 1
    shape: note
    tone: sky
  - id: c1
    label: "mark >= 75?"
    col: 1.4
    row: 1
    shape: diamond
    tone: gold
  - id: c2
    label: "mark >= 50?"
    col: 2.9
    row: 1
    shape: diamond
    tone: gold
  - id: dist
    label: "\"Distinction\""
    col: 1.4
    row: 0
    shape: pill
    tone: grape
  - id: pass
    label: "\"Pass\""
    col: 2.9
    row: 0
    shape: pill
    tone: teal
  - id: fail
    label: "\"Try again\""
    col: 2.9
    row: 2.2
    shape: pill
    tone: rose
edges:
  - from: mark
    to: c1
  - from: c1
    to: dist
    label: "yes"
  - from: c1
    to: c2
    label: "no"
  - from: c2
    to: pass
    label: "yes"
  - from: c2
    to: fail
    label: "else"
```


```python run
mark = 67
if mark >= 75:
    grade = "A"
elif mark >= 65:
    grade = "B"
elif mark >= 50:
    grade = "C"
else:
    grade = "U"
print(f"A mark of {mark} is grade {grade}")
```

## Short forms

```python run
temp = 34
print("Hot" if temp > 30 else "Pleasant")
```

## Nested conditions

```python run
has_ticket = True
age = 10
if has_ticket:
    if age < 12:
        print("Child ticket accepted")
    else:
        print("Adult ticket accepted")
else:
    print("Please buy a ticket")
```

## The match statement (Python 3.10+)

```python run
day = "Sat"
match day:
    case "Sat" | "Sun":
        print("Weekend — time for a coding project!")
    case _:
        print("School day")
```

```exercise
prompt: Complete the keyword for "else if".
code: |
  if x > 10:
      print("big")
  ___ x > 5:
      print("medium")
  else:
      print("small")
answers: [elif]
```

````challenge
id: py-if-zesa
title: Electricity units
difficulty: medium
prompt: |
  A (made-up) electricity tariff charges:
  - **$0.05** per unit for the first **50** units,
  - **$0.10** per unit for any units **above 50**.

  Write `bill(units)` that returns the total cost, rounded to 2 decimal places.

  `bill(40)` → `2.0`, `bill(70)` → `4.5`
starter: |
  def bill(units):
      pass

  print(bill(70))
tests: |
  assert bill(40) == 2.0, f"bill(40) should be 2.0, got {bill(40)}"
  assert bill(50) == 2.5, f"bill(50) should be 2.5, got {bill(50)}"
  assert bill(70) == 4.5, f"bill(70) should be 4.5, got {bill(70)}"
  assert bill(0) == 0
````

# While Loops {#while-loops}

A `while` loop repeats as long as its condition is `True`.

```python run
countdown = 5
while countdown > 0:
    print(countdown)
    countdown -= 1
print("Lift off! 🚀")
```

> Always make sure something inside the loop changes so the condition eventually becomes `False` — otherwise you get an **infinite loop**. (Our editor stops runaway programs after 10 seconds.)

## break and continue

```python run
savings = 0
week = 0
while True:
    week += 1
    savings += 15
    if savings >= 100:
        break
print(f"You reach $100 after {week} weeks")

n = 0
while n < 10:
    n += 1
    if n % 2 == 0:
        continue   # skip even numbers
    print(n)
```

```quiz
- q: What does `break` do inside a loop?
  options: ["Skips to the next iteration", "Stops the loop completely", "Pauses the program", "Restarts the loop"]
  answer: 1
```

# For Loops {#for-loops}

A `for` loop goes through each item in a sequence.

```sketch
title: "How a for loop walks a list"
caption: "The loop takes the next item, gives it a name, runs the indented block, and repeats until the list runs out."
cellW: 180
nodes:
  - id: lst
    label: "prices"
    col: 0
    row: 0
    shape: box
    tone: sky
    sub: "[8.5, 4.2, 2.8]"
  - id: next
    label: "Take next item"
    col: 1.5
    row: 0
    shape: round
    tone: gold
    sub: "p = 8.5"
  - id: body
    label: "Run the block"
    col: 3
    row: 0
    shape: round
    tone: teal
    sub: "total += p"
  - id: more
    label: "More items?"
    col: 2.25
    row: 1.3
    shape: diamond
  - id: done
    label: "After the loop"
    col: 3.6
    row: 1.3
    shape: pill
    tone: grape
edges:
  - from: lst
    to: next
  - from: next
    to: body
  - from: body
    to: more
  - from: more
    to: next
    label: "yes"
  - from: more
    to: done
    label: "no"
```


```python run
for city in ["Harare", "Bulawayo", "Mutare"]:
    print("Hello,", city)
```

## range()

`range(n)` gives the numbers 0 to n-1. `range(start, stop, step)` gives more control.

```python run
for i in range(5):
    print(i, end=" ")
print()
for i in range(2, 21, 4):
    print(i, end=" ")
print()
```

## enumerate() and zip()

```python run
learners = ["Chipo", "Sipho", "Farai"]
marks = [81, 74, 90]
for position, name in enumerate(learners, start=1):
    print(position, name)
for name, mark in zip(learners, marks):
    print(f"{name}: {mark}")
```

## Nested loops

```python run title="Times table"
for row in range(1, 4):
    for col in range(1, 4):
        print(row * col, end="\t")
    print()
```

```exercise
prompt: Complete the loop so it prints the numbers 0 to 4.
code: |
  for i in ___(5):
      print(i)
answers: [range]
```

````challenge
id: py-for-fizzbuzz
title: FizzBuzz (a classic interview question)
difficulty: medium
prompt: |
  Print the numbers from **1 to 15**, one per line, but:
  - print `Fizz` instead of numbers divisible by 3,
  - print `Buzz` instead of numbers divisible by 5,
  - print `FizzBuzz` for numbers divisible by both.
starter: |
  for n in range(1, 16):
      pass
expectedOutput: |
  1
  2
  Fizz
  4
  Buzz
  Fizz
  7
  8
  Fizz
  Buzz
  11
  Fizz
  13
  14
  FizzBuzz
````

# Functions {#functions}

A **function** is a named block of code you can run whenever you need it. Define it with `def`.

```sketch
title: "A function is a machine with a name"
caption: "Arguments go in, the body runs, and return hands one value back to the caller. Define it once with def; call it as often as you like."
cellW: 190
nodes:
  - id: a1
    label: "usd = 10"
    col: 0
    row: 0
    shape: note
    tone: sky
  - id: a2
    label: "rate = 26.8"
    col: 0
    row: 1.2
    shape: note
    tone: sky
  - id: fn
    label: "to_zig(usd, rate)"
    col: 1.6
    row: 0.6
    shape: round
    tone: gold
    sub: "def … return usd * rate"
  - id: out
    label: "268.0"
    col: 3.2
    row: 0.6
    shape: circle
    tone: teal
    sub: "returned"
edges:
  - from: a1
    to: fn
  - from: a2
    to: fn
  - from: fn
    to: out
    label: "return"
```


> **Go deeper.** The **[Functions in Depth](/learn/python-functions)** track covers every parameter kind, closures, decorators, generators, recursion, type hints and async; **[Pydantic in Depth](/learn/pydantic)** shows how to validate data at the boundaries of your programs.

```python run
def greet(name):
    print(f"Mhoro, {name}!")

greet("Tariro")
greet("Sipho")
```

## Returning values

```python run
def vat(amount, rate=0.15):
    """Return the VAT on an amount (15% by default)."""
    return round(amount * rate, 2)

print(vat(100))
print(vat(100, rate=0.10))
```

## Parameters

- **Default values** — `rate=0.15` is used if you don't pass a rate.
- **Keyword arguments** — `vat(amount=50, rate=0.1)` makes calls clearer.
- **Any number of arguments** — `*args` collects extra positional values, `**kwargs` collects named ones.

```python run
def total(*amounts):
    return sum(amounts)

def profile(**info):
    for key, value in info.items():
        print(f"{key}: {value}")

print(total(5, 10, 2.5))
profile(name="Rudo", city="Masvingo", track="Python")
```

## Why functions?

Functions let you **reuse** code, give a **name** to an idea, and **test** small pieces separately. Professional code is built from many small functions.

```exercise
prompt: Complete the keyword used to send a value back from a function.
code: |
  def double(x):
      ___ x * 2
answers: [return]
```

````challenge
id: py-functions-is-leap
title: Leap years
difficulty: medium
prompt: |
  Write `is_leap(year)` that returns `True` if the year is a leap year:
  - divisible by 4, **except**
  - years divisible by 100 are **not** leap years, **unless**
  - they are also divisible by 400.

  `is_leap(2024)` → `True`, `is_leap(1900)` → `False`, `is_leap(2000)` → `True`
starter: |
  def is_leap(year):
      pass
tests: |
  for y, expected in [(2024, True), (2023, False), (1900, False), (2000, True), (1980, True)]:
      assert is_leap(y) == expected, f"is_leap({y}) should be {expected}"
````

# Scope and Lambda {#scope-lambda}

## Scope

A variable created inside a function only exists inside that function (**local scope**). Variables created outside are **global**.

```python run
rate = 26.8   # global

def to_zig(usd):
    result = usd * rate   # result is local
    return result

print(to_zig(10))
# print(result)  # would fail: result only exists inside to_zig
```

## Lambda functions

A **lambda** is a tiny, unnamed function written in one line. They're handy for sorting.

```python run
square = lambda x: x * x
print(square(9))

learners = [("Chipo", 81), ("Sipho", 74), ("Farai", 90)]
learners.sort(key=lambda pair: pair[1], reverse=True)
print(learners)
```

```quiz
- q: Where can a variable created inside a function be used?
  options: ["Anywhere in the program", "Only inside that function", "Only after the function ends", "In other files"]
  answer: 1
- q: "What does `(lambda x: x + 1)(4)` return?"
  options: ["4", "5", "x + 1", "Error"]
  answer: 1
```

# String Methods and Formatting {#string-formatting}

Most real programs clean up and print text: names typed with extra spaces, prices that need two decimals, reports that need lined-up columns.

## Cleaning text

```python run title="Tidy messy input"
raw = "   tAFADZWA  moyo  "
clean = " ".join(raw.split())      # split() with no argument also removes extra spaces
print(repr(clean))
print(clean.title())
print(clean.upper(), clean.lower())
print("  Harare\n".strip())         # strip, lstrip and rstrip remove spaces and newlines
```

## Finding and replacing

```python run
sentence = "Python is fun and Python is useful"
print(sentence.count("Python"))
print(sentence.find("fun"))          # index of the first match, or -1
print("Java" in sentence)            # True / False
print(sentence.replace("Python", "SQL", 1))   # only the first one
print(sentence.startswith("Python"), sentence.endswith("useful"))
```

## Splitting and joining

```python run
line = "Chipo,17,Mutare,Maths"
name, age, city, subject = line.split(",")
print(name, int(age) + 1, city)

words = ["learn", "build", "ship"]
print(" · ".join(words))
print("-".join("2026-12-28".split("-")[::-1]))   # reverse a date
```

## The format mini-language

Inside an f-string, a colon starts a **format spec**: `{value:spec}`.

```python run title="Numbers that look right"
price = 1234.5
rate = 0.075
count = 42

print(f"{price:.2f}")       # 2 decimal places   -> 1234.50
print(f"{price:,.2f}")      # thousands separator -> 1,234.50
print(f"{rate:.1%}")        # percentage          -> 7.5%
print(f"{count:05d}")       # pad with zeros      -> 00042
print(f"{count:+d}")        # always show a sign  -> +42
print(f"{255:b} {255:x}")   # binary and hex
```

```python run title="A lined-up report"
rows = [("Tomatoes", 2, 1.0), ("Maize meal", 1, 8.5), ("Cooking oil", 3, 3.25)]
print(f"{'Item':<14}{'Qty':>4}{'Price':>9}")
print("-" * 27)
for item, qty, price in rows:
    print(f"{item:<14}{qty:>4}{price:>9.2f}")
total = sum(q * p for _, q, p in rows)
print(f"{'Total':<18}{total:>9.2f}")
```

| Spec | Meaning |
|---|---|
| `<10` `>10` `^10` | left, right, centre in 10 characters |
| `.2f` | fixed point, 2 decimals |
| `,` | thousands separator |
| `%` | multiply by 100 and add % |
| `05d` | integer, padded with zeros to 5 |
| `=` after a name | debug print: `f"{total=}"` shows `total=19.25` |

```exercise
prompt: Show the price with exactly two decimal places.
code: |
  price = 3.5
  print(f"{price:___}")
answers: [".2f"]
```

````challenge
id: py-strings-receipt-line
title: A receipt line
difficulty: easy
prompt: |
  Write `receipt_line(item, qty, price)` that returns one line of a receipt:

  - the item name left-aligned in 16 characters,
  - the quantity right-aligned in 3 characters,
  - the line total (qty × price) right-aligned in 10 characters with 2 decimals.

  Example: `receipt_line("Bread", 2, 1.5)` returns `"Bread             2      3.00"`.
starter: |
  def receipt_line(item, qty, price):
      pass

  print(receipt_line("Bread", 2, 1.5))
tests: |
  assert receipt_line("Bread", 2, 1.5) == "Bread             2      3.00", repr(receipt_line("Bread", 2, 1.5))
  assert receipt_line("Maize meal", 1, 8.5) == "Maize meal        1      8.50"
  assert len(receipt_line("X", 10, 100)) == 29
````

```quiz
- q: What does `f"{0.256:.1%}"` show?
  options: ['"0.3"', '"25.6%"', '"26%"', '"0.256%"']
  answer: 1
- q: What does `" a  b ".split()` return?
  options: ['[" a", "b "]', '["a", "b"]', '["", "a", "", "b", ""]', '"a b"']
  answer: 1
- q: Which method returns -1 when the text isn't found?
  options: ["index", "find", "count", "search"]
  answer: 1
  explain: index raises ValueError instead.
```

# Nested Data and Sorting {#nested-data}

Real data is rarely one flat list. It's a **list of dictionaries** (rows from a spreadsheet or an API), a **dictionary of lists** (groups), or deeper.

## A list of records

```python run title="Learners as records"
learners = [
    {"name": "Rudo", "city": "Harare", "score": 82, "tracks": ["Python", "SQL"]},
    {"name": "Tendai", "city": "Bulawayo", "score": 91, "tracks": ["Python"]},
    {"name": "Nyasha", "city": "Harare", "score": 67, "tracks": ["HTML", "CSS", "Python"]},
    {"name": "Farai", "city": "Gweru", "score": 74, "tracks": []},
]

print(learners[1]["name"])               # Tendai
print(learners[2]["tracks"][0])          # HTML
print(len(learners[2]["tracks"]))        # 3

for l in learners:
    print(f"{l['name']:<8} {l['city']:<9} {l['score']}")
```

## Sorting with a key

`sorted()` returns a new list; `list.sort()` sorts in place. The `key` function says **what to sort by**.

```python run
learners = [
    {"name": "Rudo", "city": "Harare", "score": 82},
    {"name": "Tendai", "city": "Bulawayo", "score": 91},
    {"name": "Nyasha", "city": "Harare", "score": 67},
    {"name": "Farai", "city": "Gweru", "score": 74},
]

by_score = sorted(learners, key=lambda l: l["score"], reverse=True)
print([l["name"] for l in by_score])

# Sort by city, then by score (highest first) within each city: use a tuple
by_city = sorted(learners, key=lambda l: (l["city"], -l["score"]))
print([(l["city"], l["name"]) for l in by_city])

top = max(learners, key=lambda l: l["score"])
print("Top:", top["name"])
```

## Grouping into a dictionary of lists

```python run
learners = [
    {"name": "Rudo", "city": "Harare"},
    {"name": "Tendai", "city": "Bulawayo"},
    {"name": "Nyasha", "city": "Harare"},
]

by_city = {}
for l in learners:
    by_city.setdefault(l["city"], []).append(l["name"])
print(by_city)
```

## Reading safely

```python run
learner = {"name": "Farai", "contact": {"email": "farai@example.com"}}

print(learner.get("phone", "no phone"))                      # default instead of KeyError
print(learner.get("contact", {}).get("email", "no email"))   # safe chain
```

````challenge
id: py-nested-city-average
title: Average score per city
difficulty: medium
prompt: |
  Write `city_averages(learners)` that takes a list of dicts with `"city"` and `"score"` keys and returns a dict mapping each city to its average score, rounded to 1 decimal place.

  Then write `best_city(learners)` that returns the city with the highest average (if two tie, the one that comes first alphabetically).
starter: |
  def city_averages(learners):
      pass

  def best_city(learners):
      pass

  data = [{"city": "Harare", "score": 82}, {"city": "Gweru", "score": 74}, {"city": "Harare", "score": 67}]
  print(city_averages(data))
tests: |
  data = [
      {"city": "Harare", "score": 82}, {"city": "Bulawayo", "score": 91},
      {"city": "Harare", "score": 67}, {"city": "Gweru", "score": 74}, {"city": "Bulawayo", "score": 80},
  ]
  assert city_averages(data) == {"Harare": 74.5, "Bulawayo": 85.5, "Gweru": 74.0}, city_averages(data)
  assert best_city(data) == "Bulawayo"
  assert best_city([{"city": "B", "score": 50}, {"city": "A", "score": 50}]) == "A"
````

```quiz
- q: What does `key=lambda l: l["score"]` tell sorted()?
  options: ["Sort by the whole dictionary", "Sort by each item's score", "Only keep scores", "Sort the keys"]
  answer: 1
- q: How do you sort by city and then by score, highest first?
  options: ['key=lambda l: l["city"] + l["score"]', 'key=lambda l: (l["city"], -l["score"])', "Sort twice randomly", "You can't"]
  answer: 1
- q: What does `d.get("x", 0)` do when "x" is missing?
  options: ["Raises KeyError", "Returns 0", "Adds x to d", "Returns None"]
  answer: 1
```

# Errors and Try/Except {#errors}

Errors (called **exceptions**) stop your program. You can **catch** them with `try` / `except` so your program can recover.

```sketch
title: "try, except, else, finally"
caption: "Python runs the try block. If an error is raised, it jumps to the matching except. else runs only when nothing failed; finally always runs."
cellW: 190
cellH: 110
nodes:
  - id: try
    label: "try:"
    col: 0
    row: 1
    shape: round
    tone: sky
    sub: "int(user_input)"
  - id: err
    label: "Error?"
    col: 1.4
    row: 1
    shape: diamond
    tone: gold
  - id: exc
    label: "except ValueError:"
    col: 2.8
    row: 0
    shape: round
    tone: rose
    sub: "show a friendly message"
  - id: els
    label: "else:"
    col: 2.8
    row: 2
    shape: round
    tone: teal
    sub: "use the number"
  - id: fin
    label: "finally:"
    col: 4
    row: 1
    shape: pill
    tone: grape
    sub: "always runs"
edges:
  - from: try
    to: err
  - from: err
    to: exc
    label: "yes"
  - from: err
    to: els
    label: "no"
  - from: exc
    to: fin
  - from: els
    to: fin
```


```python run
try:
    number = int("twelve")
except ValueError:
    print("That isn't a number. Please type digits like 12.")
```

## Common errors

| Error | Usual cause |
|---|---|
| `SyntaxError` | A typo in the code: missing `:` or bracket |
| `NameError` | Using a variable that doesn't exist (often a spelling mistake) |
| `TypeError` | Mixing types, e.g. `"5" + 5` |
| `IndexError` | List position that doesn't exist |
| `KeyError` | Dictionary key that doesn't exist |
| `ZeroDivisionError` | Dividing by zero |

```python run title="else and finally"
def safe_divide(a, b):
    try:
        result = a / b
    except ZeroDivisionError:
        print("Cannot divide by zero")
        return None
    else:
        return result
    finally:
        print("Calculation attempted")

print(safe_divide(10, 2))
print(safe_divide(10, 0))
```

## Raising your own errors

```python run
def set_age(age):
    if age < 0:
        raise ValueError("Age cannot be negative")
    return age

try:
    set_age(-3)
except ValueError as e:
    print("Error:", e)
```

````challenge
id: py-errors-safe-int
title: Safe number reader
difficulty: easy
prompt: |
  Write `to_number(text)` that converts text to an `int`. If the text is not a valid whole number, return `0` instead of crashing.

  `to_number("42")` → `42`, `to_number("forty")` → `0`
starter: |
  def to_number(text):
      pass
tests: |
  assert to_number("42") == 42
  assert to_number("forty") == 0, "Invalid text should return 0"
  assert to_number("-7") == -7
  assert to_number("") == 0
````

# Debugging Your Code {#debugging}

Every programmer spends a lot of time finding bugs. The skill is doing it **calmly and in order** instead of changing things at random.

## Read the traceback from the bottom

```python run title="A traceback"
def average(marks):
    return sum(marks) / len(marks)

def report(classes):
    for name, marks in classes.items():
        print(name, average(marks))

report({"Form 1": [70, 80], "Form 2": []})
```

The **last line** says what went wrong (`ZeroDivisionError: division by zero`). The lines above show **where**, from the outside in: `report` called `average`, and the crash was on `return sum(marks) / len(marks)`. Form 2 has no marks.

## Common errors and what they usually mean

| Error | Usually |
|---|---|
| `NameError: name 'x' is not defined` | a typo, or using a variable before setting it |
| `TypeError: can only concatenate str (not "int") to str` | mixing text and numbers: use an f-string or `str()` |
| `IndexError: list index out of range` | asking for item 5 of a 5-item list (the last is 4) |
| `KeyError: 'email'` | the dictionary has no such key: use `.get()` |
| `AttributeError: 'NoneType' object has no attribute ...` | a function returned `None` (often a missing `return`) |
| `IndentationError` | mixed tabs and spaces, or a missing indent after `:` |
| `ValueError: invalid literal for int()` | `int("12a")`: the text isn't a number |

## A method that works

1. **Reproduce** it with the smallest input that fails.
2. **Read** the last line and the line number.
3. **Look** at the values: print them, or use the debugger.
4. **Form one guess**, change one thing, run again.
5. **Add a test** so it can't come back.

## Print debugging, done well

```python run
def total_price(items):
    total = 0
    for name, qty, price in items:
        print(f"DEBUG {name=} {qty=} {price=}")   # the = shows each name and its value
        total += qty * price
    return total

print(total_price([("bread", 2, 1.5), ("milk", "3", 1.0)]))
```

The last debug line before the crash shows `qty='3'`, with quotes: it's text, and `"3" * 1.0` fails. Printing just before the failing line shows you the bad value at once.

## assert: check what you believe

```python run
def percentage(part, whole):
    assert whole > 0, f"whole must be positive, got {whole}"
    return round(part / whole * 100, 1)

print(percentage(45, 60))
```

## The debugger

In VS Code, click left of a line number to set a **breakpoint**, then press **F5**. The program stops there, and you can see every variable, step line by line (**F10**) and step into functions (**F11**). In any script you can also write `breakpoint()` to stop at that line in the terminal debugger.

```quiz
- q: Which line of a traceback tells you the kind of error?
  options: ["The first", "The last", "The middle", "None of them"]
  answer: 1
- q: What does `print(f"{qty=}")` show when qty is 3?
  options: ['"3"', '"qty=3"', '"=3"', '"{qty=}"']
  answer: 1
- q: An AttributeError saying a NoneType object has no attribute upper often means…
  options: ["upper() is broken", "A function returned None, usually a missing return", "The string is empty", "Python needs updating"]
  answer: 1
```

# Modules and pip {#modules}

A **module** is a file of Python code you can reuse. Python comes with a large **standard library** of modules.

```sketch
title: "Where imported code comes from"
caption: "import looks in the standard library, your own files, and packages installed with pip from the Python Package Index (PyPI)."
cellW: 180
nodes:
  - id: main
    label: "main.py"
    col: 2
    row: 1
    shape: doc
    tone: gold
    sub: "import …"
  - id: std
    label: "Standard library"
    col: 0
    row: 0
    shape: db
    tone: sky
    sub: "math · json · csv"
  - id: own
    label: "Your files"
    col: 0
    row: 2
    shape: doc
    tone: teal
    sub: "helpers.py"
  - id: pypi
    label: "PyPI"
    col: 4
    row: 0
    shape: db
    tone: grape
    sub: "500k+ packages"
  - id: site
    label: "Installed packages"
    col: 4
    row: 2
    shape: db
    sub: "requests · pandas"
edges:
  - from: std
    to: main
    label: "built in"
  - from: own
    to: main
  - from: pypi
    to: site
    label: "pip install"
  - from: site
    to: main
```


```python run
import math
from datetime import date
import statistics as stats

print(math.factorial(5))
print(date.today().year)
print(stats.mean([60, 75, 90]))
```

## Your own modules

If you save functions in `helpers.py`, another file in the same folder can use them:

```python
# helpers.py
def greet(name):
    return f"Mhoro, {name}!"
```

```python
# main.py
from helpers import greet
print(greet("Kudzai"))
```

## Installing packages with pip

**pip** downloads packages from PyPI, the Python Package Index (over 500,000 packages).

```bash
pip install requests
pip install pandas matplotlib
pip list
```

> **Use a virtual environment** for each project so packages don't clash:
>
> `python -m venv .venv` then activate it — `.venv\Scripts\activate` on Windows or `source .venv/bin/activate` on Mac/Linux.

In this browser editor, popular packages like `numpy` and `pandas` install automatically when you import them:

```python run title="NumPy in your browser"
import numpy as np
rainfall_mm = np.array([190, 170, 90, 30, 5, 0])
print("Total:", rainfall_mm.sum(), "mm")
print("Wettest month index:", rainfall_mm.argmax())
```

```quiz
- q: Which command installs a package from PyPI?
  options: ["python get requests", "pip install requests", "import requests", "npm install requests"]
  answer: 1
```

# Virtual Environments and Packages {#venv}

Different projects need different packages, and sometimes different versions of the same package. A **virtual environment** is a private folder of packages for one project, so projects never fight.

## Create and use one

```bash
cd my-project
python -m venv .venv            # create it (once per project)

# Turn it on
source .venv/bin/activate       # macOS and Linux
.venv\Scripts\activate          # Windows

python -m pip install requests pandas   # installs into .venv only
python -m pip list
deactivate                      # turn it off
```

When it's on, your prompt shows `(.venv)`. VS Code picks it up when you choose **Python: Select Interpreter**.

## Record what you need

```bash
python -m pip freeze > requirements.txt     # exact versions you have now
python -m pip install -r requirements.txt   # recreate them on another computer
```

```text
# requirements.txt
pandas==2.2.3
requests==2.32.3
```

## pyproject.toml: the modern project file

Bigger projects describe themselves in `pyproject.toml`:

```text
[project]
name = "market-tracker"
version = "0.1.0"
requires-python = ">=3.11"
dependencies = [
  "requests>=2.32",
  "pandas>=2.2",
]

[project.optional-dependencies]
dev = ["pytest>=8", "ruff"]
```

```bash
python -m pip install -e ".[dev]"   # install your project and its dev tools
```

## Faster tools

**uv** is a newer, very fast tool that creates environments and installs packages: `uv venv`, then `uv pip install requests`, or `uv add requests` in a uv project. The ideas are the same.

## Rules

- One virtual environment **per project**, inside the project folder.
- **Never commit** `.venv/`: add it to `.gitignore`.
- **Do commit** `requirements.txt` or `pyproject.toml`.
- Always use `python -m pip` so you install into the Python you're actually running.

```exercise
prompt: Complete the command that creates a virtual environment in a folder called .venv.
lang: bash
code: |
  python -m ___ .venv
answers: [venv]
```

```quiz
- q: Why use a virtual environment?
  options: ["It makes Python faster", "Each project gets its own packages and versions", "It's required to run Python", "It hides your code"]
  answer: 1
- q: Which file should you commit to Git?
  options: [".venv/", "requirements.txt", "__pycache__/", "Both .venv and requirements.txt"]
  answer: 1
- q: What does `pip freeze > requirements.txt` do?
  options: ["Stops pip", "Saves the exact installed versions to a file", "Deletes packages", "Updates every package"]
  answer: 1
```

# File Handling {#files}

Programs often read and write files. Use `open()` with a **mode**: `"r"` read, `"w"` write (replaces), `"a"` append.

The `with` statement closes the file for you automatically.

```python run
with open("shopping.txt", "w") as f:
    f.write("Roller meal\n")
    f.write("Cooking oil\n")

with open("shopping.txt", "a") as f:
    f.write("Sugar\n")

with open("shopping.txt") as f:
    for line in f:
        print("-", line.strip())
```

## CSV files

CSV (comma-separated values) is the most common way to share table data — every spreadsheet can save it.

```python run
import csv

rows = [["name", "town", "score"], ["Chipo", "Harare", 81], ["Sipho", "Bulawayo", 74]]
with open("results.csv", "w", newline="") as f:
    csv.writer(f).writerows(rows)

with open("results.csv") as f:
    for record in csv.DictReader(f):
        print(record["name"], "from", record["town"], "scored", record["score"])
```

> The browser editor has a temporary file system — files disappear when you reload. On your own computer they are saved to disk.

```exercise
prompt: Complete the mode to add to the end of a file without deleting what is already there.
code: |
  with open("log.txt", ___) as f:
      f.write("new line\n")
answers: [['"a"', "'a'"]]
```

# Paths and Folders with pathlib {#pathlib}

`pathlib` treats file paths as objects, so the same code works on Windows (`C:\Users\...`) and on macOS and Linux (`/home/...`).

```python run title="Build paths, make folders, write files"
from pathlib import Path

project = Path("school")
reports = project / "reports" / "2026"        # / joins path parts
reports.mkdir(parents=True, exist_ok=True)     # make every missing folder, no error if it exists

note = reports / "term1.txt"
note.write_text("Term 1 results are ready.\n", encoding="utf-8")
print(note.read_text(encoding="utf-8"))

print(note.name, note.stem, note.suffix)       # term1.txt term1 .txt
print(note.parent)                             # school/reports/2026
print(note.exists(), note.is_file(), reports.is_dir())
```

## Listing and searching

```python run
from pathlib import Path

base = Path("demo")
for sub in ["notes", "images", "notes/old"]:
    (base / sub).mkdir(parents=True, exist_ok=True)
for name in ["notes/a.txt", "notes/b.md", "notes/old/c.txt", "images/logo.svg"]:
    (base / name).write_text("x", encoding="utf-8")

print("Direct children:", sorted(p.name for p in base.iterdir()))
print("All .txt files:", sorted(str(p) for p in base.rglob("*.txt")))
print("Markdown in notes:", [p.name for p in (base / "notes").glob("*.md")])
```

`glob("*.txt")` searches one folder; `rglob("*.txt")` searches every folder below it.

## Renaming and deleting

```python run
from pathlib import Path

draft = Path("draft.txt")
draft.write_text("first version", encoding="utf-8")
final = draft.rename("final.txt")       # returns the new path
print(final.exists(), draft.exists())
final.unlink()                          # delete a file (rmdir() deletes an empty folder)
print(final.exists())
```

Always pass `encoding="utf-8"` when reading or writing text, so names like "Nyaradzo" or "Ndebele" with special characters read the same on every computer.

```exercise
prompt: Join the folder and the file name into one path using pathlib's operator.
code: |
  from pathlib import Path
  folder = Path("reports")
  file = folder ___ "term1.txt"
answers: ["/"]
```

```quiz
- q: What does `Path("a") / "b" / "c.txt"` create?
  options: ["A division error", "The path a/b/c.txt", "Three files", "A string a/b/c.txt only on Linux"]
  answer: 1
- q: Which call finds .csv files in a folder and all its subfolders?
  options: ['glob("*.csv")', 'rglob("*.csv")', 'iterdir("*.csv")', 'find("*.csv")']
  answer: 1
- q: What does `mkdir(parents=True, exist_ok=True)` avoid?
  options: ["Creating folders", "Errors when parent folders are missing or the folder already exists", "Deleting files", "Using Windows paths"]
  answer: 1
```

# CSV Files {#csv}

**CSV** (comma-separated values) is how spreadsheets, school systems and banks export data. Python's `csv` module reads and writes it correctly, including commas inside quoted text.

## Write a CSV

```python run title="Save results"
import csv

results = [
    {"name": "Rudo", "subject": "Maths", "mark": 82},
    {"name": "Tendai", "subject": "Maths", "mark": 91},
    {"name": "Nyasha", "subject": "English", "mark": 67},
    {"name": "Farai", "subject": "English", "mark": 74},
]

with open("results.csv", "w", newline="", encoding="utf-8") as f:
    writer = csv.DictWriter(f, fieldnames=["name", "subject", "mark"])
    writer.writeheader()
    writer.writerows(results)

print(open("results.csv", encoding="utf-8").read())
```

## Read a CSV

`csv.DictReader` gives you one dictionary per row, using the header line as keys. **Every value arrives as text**, so convert numbers yourself.

```python run title="Read and summarise"
import csv

with open("results.csv", "w", newline="", encoding="utf-8") as f:
    f.write("name,subject,mark\nRudo,Maths,82\nTendai,Maths,91\nNyasha,English,67\nFarai,English,74\n")

with open("results.csv", newline="", encoding="utf-8") as f:
    rows = list(csv.DictReader(f))

print(rows[0])                       # {'name': 'Rudo', 'subject': 'Maths', 'mark': '82'}
marks = [int(r["mark"]) for r in rows]
print("Average:", sum(marks) / len(marks))

by_subject = {}
for r in rows:
    by_subject.setdefault(r["subject"], []).append(int(r["mark"]))
for subject, ms in by_subject.items():
    print(f"{subject:<8} best {max(ms)}  average {sum(ms) / len(ms):.1f}")
```

## Quotes and commas inside values

```python run
import csv, io

text = 'name,address\nChipo,"12 Samora Machel Ave, Harare"\n'
for row in csv.reader(io.StringIO(text)):
    print(row)
```

The address keeps its comma because it was quoted. Splitting the line with `.split(",")` would have broken it, which is why you use the `csv` module.

Always open CSV files with `newline=""`, as the `csv` docs say; otherwise you can get blank lines between rows on Windows.

````challenge
id: py-csv-subject-report
title: Subject report from CSV text
difficulty: medium
prompt: |
  Write `subject_report(csv_text)` that reads CSV text with the columns `name,subject,mark` and returns a dict mapping each subject to a dict with:

  - `"count"`: how many marks,
  - `"average"`: the average mark rounded to 1 decimal,
  - `"top"`: the name of the learner with the highest mark in that subject.

  Use the `csv` module (hint: `csv.DictReader(io.StringIO(csv_text))`).
starter: |
  import csv, io

  def subject_report(csv_text):
      pass

  print(subject_report("name,subject,mark\nRudo,Maths,82\nTendai,Maths,91\n"))
tests: |
  text = "name,subject,mark\nRudo,Maths,82\nTendai,Maths,91\nNyasha,English,67\nFarai,English,74\nChipo,Maths,70\n"
  r = subject_report(text)
  assert r["Maths"] == {"count": 3, "average": 81.0, "top": "Tendai"}, r
  assert r["English"] == {"count": 2, "average": 70.5, "top": "Farai"}, r
  assert subject_report('name,subject,mark\n"Moyo, T",Art,88\n') == {"Art": {"count": 1, "average": 88.0, "top": "Moyo, T"}}
````

```quiz
- q: What type are the values csv.DictReader gives you?
  options: ["Numbers where possible", "Always strings", "Lists", "Whatever the header says"]
  answer: 1
- q: Why not split CSV lines with .split(",")?
  options: ["It's slower", "Quoted values can contain commas", "split doesn't work on files", "It removes the header"]
  answer: 1
- q: Which argument should you pass to open() for CSV files?
  options: ['mode="csv"', 'newline=""', "binary=True", 'sep=","']
  answer: 1
```

# Classes and Objects {#classes}

Python is **object-oriented**. A **class** is a blueprint; an **object** is something built from it.

```sketch
title: "One class, many objects"
caption: "A class is the blueprint: which data each object holds and what it can do. Every object made from it has its own values."
cellW: 210
cellH: 100
nodes:
  - id: cls
    label: "class Product"
    col: 0
    row: 1
    shape: doc
    tone: gold
    sub: "name · price · discount()"
  - id: o1
    label: "maize"
    col: 1.6
    row: 0
    shape: round
    tone: sky
    sub: "price 8.50"
  - id: o2
    label: "lantern"
    col: 1.6
    row: 1
    shape: round
    tone: teal
    sub: "price 15.00"
  - id: o3
    label: "basket"
    col: 1.6
    row: 2
    shape: round
    tone: grape
    sub: "price 18.00"
edges:
  - from: cls
    to: o1
    label: "Product(…)"
  - from: cls
    to: o2
  - from: cls
    to: o3
```


```python run
class Learner:
    def __init__(self, name, city):
        self.name = name
        self.city = city
        self.xp = 0

    def complete_lesson(self, points=10):
        self.xp += points
        return f"{self.name} now has {self.xp} XP"

chipo = Learner("Chipo", "Harare")
sipho = Learner("Sipho", "Bulawayo")
print(chipo.complete_lesson())
print(chipo.complete_lesson(25))
print(sipho.name, sipho.xp)
```

- `__init__` runs when an object is created and sets its starting data.
- `self` refers to the object itself.
- Functions inside a class are called **methods**.

## A nicer printout with __str__

```python run
class Product:
    def __init__(self, name, price):
        self.name = name
        self.price = price

    def __str__(self):
        return f"{self.name} (${self.price:.2f})"

print(Product("Solar lantern", 15))
```

````challenge
id: py-classes-account
title: Mobile wallet
difficulty: medium
prompt: |
  Create a class `Wallet` with:
  - a `balance` attribute that starts at `0`,
  - a method `deposit(amount)` that adds to the balance,
  - a method `send(amount)` that subtracts from the balance **only if there is enough money** and returns `True`; otherwise it leaves the balance unchanged and returns `False`.
starter: |
  class Wallet:
      def __init__(self):
          pass

  w = Wallet()
  w.deposit(20)
  print(w.send(5), w.balance)
tests: |
  w = Wallet()
  assert w.balance == 0, "A new wallet should have a balance of 0"
  w.deposit(20)
  assert w.balance == 20
  assert w.send(5) is True and w.balance == 15, "Sending 5 from 20 should succeed and leave 15"
  assert w.send(100) is False and w.balance == 15, "Sending more than the balance should fail and change nothing"
````

# Inheritance {#inheritance}

**Inheritance** lets a class reuse another class's code and add its own.

```python run
class Vehicle:
    def __init__(self, name, seats):
        self.name = name
        self.seats = seats

    def describe(self):
        return f"{self.name} with {self.seats} seats"

class Kombi(Vehicle):
    def __init__(self, route):
        super().__init__("Kombi", 15)
        self.route = route

    def describe(self):   # override
        return super().describe() + f" on the {self.route} route"

print(Vehicle("Bicycle", 1).describe())
print(Kombi("Town–Mbare").describe())
```

`super()` calls the parent class. A child class can **override** a method by defining one with the same name.

```quiz
- q: What does `super().__init__(...)` do?
  options: ["Deletes the parent class", "Calls the parent class's constructor", "Creates a new class", "Imports a module"]
  answer: 1
```

# Type Hints {#type-hints}

**Type hints** say what kind of value a variable, parameter or return value should be. Python doesn't enforce them when the program runs, but your editor and tools like **mypy** use them to catch mistakes before you run anything.

```python run
def bill(units: int, rate: float = 0.10) -> float:
    return round(units * rate, 2)

names: list[str] = ["Rudo", "Tendai"]
ages: dict[str, int] = {"Rudo": 17}
point: tuple[float, float] = (-17.83, 31.05)

print(bill(120))
```

## Optional values and unions

```python run
def find_learner(name: str, learners: list[str]) -> str | None:   # a str, or None if not found
    return name if name in learners else None

def parse_mark(value: str | int) -> int:
    return int(value)

result = find_learner("Farai", ["Rudo", "Tendai"])
if result is None:
    print("not found")
print(parse_mark("82") + parse_mark(8))
```

`str | None` is the modern spelling (Python 3.10+) of `Optional[str]`.

## Typing your own structures

```python run
from typing import Literal, TypedDict

Level = Literal["beginner", "intermediate", "advanced"]

class Course(TypedDict):          # the shape of a dict, such as JSON from an API
    title: str
    lessons: int
    level: Level

def describe(course: Course) -> str:
    return f"{course['title']}: {course['lessons']} lessons ({course['level']})"

python: Course = {"title": "Python", "lessons": 44, "level": "beginner"}
print(describe(python))
```

The next lesson, **Dataclasses**, uses the same hints to describe the fields of a class.

## Checking hints

```bash
python -m pip install mypy
mypy main.py
```

```text
main.py:4: error: Argument 1 to "bill" has incompatible type "str"; expected "int"
```

VS Code's Python extension (Pylance) shows the same red underlines as you type. Hints are most valuable on **function signatures** and **data structures**; you don't need them on every local variable.

```quiz
- q: What happens at run time if you pass a str where the hint says int?
  options: ["Python raises TypeError immediately", "Nothing special; hints are checked by tools, not enforced at run time", "The value is converted", "The program won't start"]
  answer: 1
- q: What does `-> str | None` say?
  options: ["The function takes a string", "The function returns a string or None", "The function never returns", "The function returns both"]
  answer: 1
- q: Which tool checks type hints?
  options: ["pip", "mypy", "venv", "black"]
  answer: 1
```

# Dataclasses and Enums {#dataclasses}

## Dataclasses: classes for holding data

Writing `__init__`, a readable print-out and `==` by hand for every data class is repetitive. `@dataclass` writes them for you.

```python run title="A learner record"
from dataclasses import dataclass, field

@dataclass
class Learner:
    name: str
    city: str
    score: int = 0
    tracks: list[str] = field(default_factory=list)   # a new empty list for each learner

    def passed(self) -> bool:
        return self.score >= 50

rudo = Learner("Rudo", "Harare", 82, ["Python"])
farai = Learner("Farai", "Gweru")

print(rudo)                     # a readable repr, for free
print(farai.score, farai.tracks)
print(rudo == Learner("Rudo", "Harare", 82, ["Python"]))   # == compares the fields
print(rudo.passed())
```

Never write `tracks: list = []` as a default: every learner would share **one** list. `field(default_factory=list)` gives each its own.

## Frozen and ordered

```python run
from dataclasses import dataclass

@dataclass(frozen=True, order=True)
class Version:
    major: int
    minor: int
    patch: int = 0

versions = [Version(1, 10), Version(1, 2, 5), Version(2, 0)]
print(sorted(versions))          # order=True compares field by field
print(max(versions))

v = Version(1, 0)
try:
    v.major = 9                  # frozen=True: can't change after creation
except Exception as e:
    print(type(e).__name__)
```

## Enums: a fixed set of choices

Use an **Enum** instead of loose strings like `"paid"` and `"pending"`, so a typo becomes an error instead of a silent bug.

```python run
from enum import Enum

class Status(Enum):
    PENDING = "pending"
    PAID = "paid"
    REFUNDED = "refunded"

order_status = Status.PAID
print(order_status, order_status.value)
print(order_status is Status.PAID)
print(Status("pending"))                     # look up by value
print([s.name for s in Status])              # every choice

match order_status:
    case Status.PAID:
        print("Send the receipt")
    case Status.PENDING:
        print("Remind them to pay")
```

````challenge
id: py-dataclass-invoice
title: An invoice dataclass
difficulty: medium
prompt: |
  Create a dataclass `Item` with `name: str`, `price: float` and `qty: int = 1`.

  Create a dataclass `Invoice` with `customer: str` and `items: list[Item]` (a new empty list by default). Give `Invoice`:

  - `add(item)` to append an item,
  - `total()` returning the sum of `price * qty`, rounded to 2 decimals.
starter: |
  from dataclasses import dataclass, field

  # define Item and Invoice here

  inv = Invoice("Chipo")
  inv.add(Item("Bread", 1.5, 2))
  print(inv.total())
tests: |
  inv = Invoice("Chipo")
  inv.add(Item("Bread", 1.5, 2))
  inv.add(Item("Milk", 1.25))
  assert inv.total() == 4.25, inv.total()
  assert Invoice("A").items == [] and Invoice("B").items is not Invoice("C").items, "each invoice needs its own list"
  assert Item("Tea", 2.0) == Item("Tea", 2.0, 1)
````

```quiz
- q: What does @dataclass write for you?
  options: ["Only the docstring", "__init__, a readable repr and == based on the fields", "A database table", "Getters and setters"]
  answer: 1
- q: Why use field(default_factory=list)?
  options: ["It's faster", "So each object gets its own new list instead of sharing one", "Lists aren't allowed as types", "To make the field private"]
  answer: 1
- q: What is an Enum good for?
  options: ["Counting", "A fixed set of named choices", "Encryption", "Sorting"]
  answer: 1
```

# Special Methods {#special-methods}

Methods with double underscores ("dunder" methods) let your objects work with Python's built-in operations: `print()`, `len()`, `+`, `==`, `in` and `for` loops.

```python run title="A Money type"
class Money:
    def __init__(self, cents, currency="USD"):
        self.cents = cents
        self.currency = currency

    def __repr__(self):                       # what you see in the shell and in lists
        return f"Money({self.cents}, {self.currency!r})"

    def __str__(self):                        # what print() shows
        return f"{self.currency} {self.cents / 100:,.2f}"

    def __add__(self, other):                 # a + b
        if self.currency != other.currency:
            raise ValueError("Can't add different currencies")
        return Money(self.cents + other.cents, self.currency)

    def __eq__(self, other):                  # a == b
        return isinstance(other, Money) and (self.cents, self.currency) == (other.cents, other.currency)

    def __lt__(self, other):                  # a < b, which also makes sorted() work
        return self.cents < other.cents

fee = Money(3500)
book = Money(1250)
print(fee + book)
print(fee == Money(3500), book < fee)
print(sorted([fee, book]))
```

## Containers

```python run
class Playlist:
    def __init__(self, songs):
        self.songs = list(songs)

    def __len__(self):
        return len(self.songs)

    def __getitem__(self, i):          # p[0], slicing and for-loops
        return self.songs[i]

    def __contains__(self, title):     # "x" in p
        return title in self.songs

p = Playlist(["Neria", "Mai Varamba", "Hapana Mutorwa"])
print(len(p), p[0], "Neria" in p)
for song in p:
    print("-", song)
```

| Method | Makes this work |
|---|---|
| `__init__` | `Money(100)` |
| `__repr__`, `__str__` | the shell, `print()`, f-strings |
| `__eq__`, `__lt__` | `==`, `<`, `sorted()` |
| `__add__`, `__sub__`, `__mul__` | `+`, `-`, `*` |
| `__len__`, `__getitem__`, `__contains__` | `len()`, `obj[i]`, `in`, for-loops |
| `__enter__`, `__exit__` | `with obj:` (see Context Managers) |
| `__call__` | `obj()` like a function |

```quiz
- q: Which method controls what print(obj) shows?
  options: ["__repr__ only", "__str__ (falling back to __repr__)", "__print__", "__show__"]
  answer: 1
- q: Defining __lt__ lets you…
  options: ["Delete objects", "Use < and sort a list of your objects", "Loop over the object", "Add objects"]
  answer: 1
- q: Which method makes `len(obj)` work?
  options: ["__size__", "__len__", "__count__", "__length__"]
  answer: 1
```

# Comprehensions and Iterators {#comprehensions}

A **list comprehension** builds a list in one readable line.

```python run
prices_usd = [1.00, 2.50, 4.20]
prices_zig = [round(p * 26.8, 2) for p in prices_usd]
print(prices_zig)

marks = [45, 82, 67, 90, 38]
passes = [m for m in marks if m >= 50]
print(passes)
```

Dictionary and set comprehensions work the same way:

```python run
names = ["chipo", "sipho", "farai"]
lengths = {n.title(): len(n) for n in names}
print(lengths)
```

## Generators

A **generator** produces values one at a time with `yield`, saving memory for large data:

```python run
def even_numbers(limit):
    n = 0
    while n <= limit:
        yield n
        n += 2

print(list(even_numbers(10)))
print(sum(x * x for x in range(1, 4)))
```

```exercise
prompt: Complete the comprehension that makes a list of squares of 1 to 5.
code: |
  squares = [n * n ___ n in range(1, 6)]
answers: [for]
```

# The collections Module {#collections}

`collections` has ready-made containers for jobs you'd otherwise write by hand.

## Counter: count anything

```python run
from collections import Counter

votes = ["Python", "SQL", "Python", "HTML", "Python", "SQL"]
c = Counter(votes)
print(c)
print(c["Python"], c["Java"])        # missing keys count as 0
print(c.most_common(2))

words = "the cat and the dog and the bird".split()
print(Counter(words).most_common(1))
```

## defaultdict: no more "is the key there yet?"

```python run
from collections import defaultdict

sales = [("Mbare", 12.5), ("Sakubva", 8.0), ("Mbare", 3.5), ("Gweru", 6.0)]

totals = defaultdict(float)          # missing keys start at 0.0
groups = defaultdict(list)           # missing keys start as []
for market, amount in sales:
    totals[market] += amount
    groups[market].append(amount)

print(dict(totals))
print(dict(groups))
```

## namedtuple: a tiny read-only record

```python run
from collections import namedtuple

Point = namedtuple("Point", ["lat", "lon"])
harare = Point(-17.83, 31.05)
print(harare.lat, harare[1])
print(harare._replace(lat=-17.80))
```

(For anything bigger, use a dataclass.)

## deque: fast at both ends

```python run
from collections import deque

queue = deque(["Rudo", "Tendai"])
queue.append("Nyasha")          # join at the back
first = queue.popleft()         # serve from the front, fast even for millions of items
print(first, list(queue))

recent = deque(maxlen=3)        # keeps only the last 3
for page in ["home", "python", "sql", "careers", "plans"]:
    recent.append(page)
print(list(recent))
```

````challenge
id: py-collections-top-words
title: Top words
difficulty: easy
prompt: |
  Write `top_words(text, n)` that returns the `n` most common words in `text` as a list of `(word, count)` tuples, most common first.

  Ignore case, and strip the punctuation `.,!?` from the ends of words. If two words have the same count, keep the one that appeared first in the text first (this is what `Counter.most_common` does).
starter: |
  from collections import Counter

  def top_words(text, n):
      pass

  print(top_words("Learn, build, ship. Build more!", 2))
tests: |
  assert top_words("Learn, build, ship. Build more!", 2) == [("build", 2), ("learn", 1)], top_words("Learn, build, ship. Build more!", 2)
  assert top_words("a b a c b a", 1) == [("a", 3)]
  assert top_words("Hi! hi? HI.", 5) == [("hi", 3)]
````

```quiz
- q: What does Counter(["a", "b", "a"])["a"] return?
  options: ["1", "2", "3", "KeyError"]
  answer: 1
- q: Why use defaultdict(list)?
  options: ["It sorts lists", "Missing keys start as an empty list, so you can append straight away", "It's read-only", "It removes duplicates"]
  answer: 1
- q: What is deque good at?
  options: ["Sorting", "Adding and removing quickly at both ends", "Counting", "Storing key-value pairs"]
  answer: 1
```

# itertools and functools {#itertools}

Two standard-library modules full of small tools for working with sequences and functions.

## itertools

```python run
from itertools import chain, combinations, groupby, islice, permutations, product, accumulate

print(list(chain([1, 2], [3], [4, 5])))                 # join iterables
print(list(combinations(["Rudo", "Tendai", "Nyasha"], 2)))   # every pair, order doesn't matter
print(len(list(permutations("ABC"))))                   # every ordering: 6
print(list(product(["S", "M", "L"], ["red", "blue"])))  # every size with every colour
print(list(accumulate([5, 3, 8, 2])))                   # running totals
print(list(islice(range(1_000_000), 3)))                # first 3 without building the list
```

## groupby (sort first!)

`groupby` groups **neighbouring** items with the same key, so sort by that key first.

```python run
from itertools import groupby

sales = [("Gweru", 6), ("Mbare", 12), ("Gweru", 4), ("Mbare", 3), ("Sakubva", 8)]
sales.sort(key=lambda s: s[0])
for market, rows in groupby(sales, key=lambda s: s[0]):
    print(market, sum(amount for _, amount in rows))
```

## functools

```python run
from functools import lru_cache, partial, reduce

@lru_cache(maxsize=None)          # remember results: a slow recursive function becomes fast
def ways_to_climb(steps):
    if steps <= 1:
        return 1
    return ways_to_climb(steps - 1) + ways_to_climb(steps - 2)

print(ways_to_climb(80))

def price_with_vat(amount, rate):
    return round(amount * (1 + rate), 2)

zim_vat = partial(price_with_vat, rate=0.155)   # fix one argument
print(zim_vat(100))

print(reduce(lambda a, b: a * b, [1, 2, 3, 4, 5]))   # fold a list into one value
```

```quiz
- q: Why must you sort before itertools.groupby?
  options: ["It's faster", "It only groups items that are next to each other", "groupby needs numbers", "It doesn't; order never matters"]
  answer: 1
- q: What does @lru_cache do?
  options: ["Deletes old results", "Remembers results for arguments it has seen", "Runs the function in parallel", "Limits recursion"]
  answer: 1
- q: How many pairs does combinations(["a", "b", "c"], 2) give?
  options: ["2", "3", "6", "9"]
  answer: 1
```

# Dates and JSON {#dates-json}

## Dates

```python run
from datetime import date, datetime, timedelta

today = date.today()
independence = date(today.year, 4, 18)
if independence < today:
    independence = date(today.year + 1, 4, 18)
print("Days until Independence Day:", (independence - today).days)

now = datetime.now()
print(now.strftime("%A %d %B %Y, %H:%M"))
print("In 30 days:", today + timedelta(days=30))
```

## JSON

**JSON** is the text format almost every web API uses. Python's `json` module converts between JSON text and Python dictionaries/lists.

```python run
import json

learner = {"name": "Rudo", "tracks": ["Python", "SQL"], "active": True}
text = json.dumps(learner, indent=2)
print(text)

data = json.loads('{"city": "Kwekwe", "population": 100000}')
print(data["city"])
```

```quiz
- q: Which function turns a Python dictionary into JSON text?
  options: ["json.loads", "json.dumps", "json.read", "dict.to_json"]
  answer: 1
  explain: dumps = "dump to string". loads = "load from string".
```

# Regular Expressions {#regex}

A **regular expression** (regex) is a pattern for finding or checking text: phone numbers, emails, dates, codes in a document.

```python run title="Find every phone number"
import re

text = "Call 077 123 4567 or +263 71 987 6543. Office: 0242-700-100."
pattern = r"(\+263|0)\s?7\d[\s-]?\d{3}[\s-]?\d{4}"
for m in re.finditer(pattern, text):
    print(m.group())
```

Always write patterns as **raw strings** (`r"..."`), so `\d` reaches the regex engine untouched.

## The pieces

| Pattern | Matches |
|---|---|
| `\d` | a digit |
| `\w` | a letter, digit or `_` |
| `\s` | a space, tab or newline |
| `.` | any character except newline |
| `[aeiou]` / `[^aeiou]` | one of these / anything but these |
| `*` `+` `?` | 0 or more, 1 or more, 0 or 1 |
| `{3}` `{2,4}` | exactly 3, between 2 and 4 |
| `^` `$` | start and end of the text |
| `( )` | a group you can pull out |
| `a|b` | a or b |

## The functions

```python run
import re

print(re.search(r"\d{4}", "Form 4, class of 2026").group())    # first match anywhere
print(re.fullmatch(r"[A-Z]{3}\d{3}", "ABC123") is not None)     # the whole text must match
print(re.findall(r"#(\w+)", "Learn #python and #sql today"))      # every match (just the group)
print(re.sub(r"\s+", " ", "too    many     spaces"))             # replace
print(re.split(r"[;,]\s*", "maths, science;english"))           # split on a pattern
```

## Named groups

```python run
import re

log = "2026-12-28 14:05 ERROR payment failed for order 1042"
m = re.match(r"(?P<date>\d{4}-\d{2}-\d{2}) (?P<time>\d{2}:\d{2}) (?P<level>\w+) (?P<msg>.*)", log)
print(m.group("level"), "|", m.group("msg"))
print(m.groupdict())
```

Regex is powerful but easy to make unreadable. For simple checks, `str` methods (`startswith`, `isdigit`, `in`) are clearer. For emails and URLs, use a library or a simple check plus a confirmation email.

````challenge
id: py-regex-order-ids
title: Pull out order numbers
difficulty: medium
prompt: |
  Order numbers look like `ORD-` followed by exactly 5 digits, for example `ORD-01042`.

  Write `order_ids(text)` that returns every order number in `text` as a list of **integers** (so `ORD-01042` becomes `1042`), in the order they appear. Don't match more than 5 digits: `ORD-123456` is not an order number.
starter: |
  import re

  def order_ids(text):
      pass

  print(order_ids("Paid: ORD-01042, ORD-00007. Pending ORD-99999"))
tests: |
  assert order_ids("Paid: ORD-01042, ORD-00007. Pending ORD-99999") == [1042, 7, 99999], order_ids("Paid: ORD-01042, ORD-00007. Pending ORD-99999")
  assert order_ids("nothing here") == []
  assert order_ids("ORD-123456 and ORD-1234 and ord-12345") == [], order_ids("ORD-123456 and ORD-1234 and ord-12345")
````

```quiz
- q: What does \d{3} match?
  options: ["The letter d three times", "Exactly three digits", "Up to three digits", "A 3-digit word"]
  answer: 1
- q: Which function checks that the whole string matches?
  options: ["re.search", "re.fullmatch", "re.findall", "re.sub"]
  answer: 1
- q: Why write patterns as r"..."?
  options: ['They run faster', 'So backslashes like \d reach the regex unchanged', 'Regex requires uppercase', 'To make them read-only']
  answer: 1
```

# Context Managers {#context-managers}

You've used `with open(...) as f:`. The `with` statement guarantees **clean-up happens**, even if an error is raised inside: the file is closed, the lock released, the connection returned.

```python run
with open("notes.txt", "w", encoding="utf-8") as f:
    f.write("Week 1: loops\n")
print(f.closed)          # True: closed for you when the block ended
```

## Write your own with contextlib

```python run title="Time any block of code"
import time
from contextlib import contextmanager

@contextmanager
def timer(label):
    start = time.perf_counter()
    try:
        yield                      # the body of the with block runs here
    finally:
        print(f"{label}: {time.perf_counter() - start:.4f}s")

with timer("sum of squares"):
    total = sum(n * n for n in range(200_000))
print(total)
```

The code before `yield` is the set-up, the code after it (in `finally`) is the clean-up, and it runs even if the block fails.

## A class-based one

```python run
class Transaction:
    def __init__(self, account):
        self.account = account

    def __enter__(self):
        self.saved = dict(self.account)     # take a snapshot
        return self.account

    def __exit__(self, exc_type, exc, tb):
        if exc_type is not None:
            self.account.clear()
            self.account.update(self.saved)  # roll back on any error
            print("Rolled back:", exc)
        return True                          # True swallows the error; False lets it continue

wallet = {"balance": 100}
with Transaction(wallet) as w:
    w["balance"] -= 30
    raise ValueError("network dropped")
print(wallet)
```

## Handy ones in the standard library

```python run
from contextlib import suppress
import os

with suppress(FileNotFoundError):          # ignore one specific error
    os.remove("does-not-exist.txt")
print("carried on")
```

`with` also manages database connections (`sqlite3`), locks (`threading.Lock`), temporary folders (`tempfile.TemporaryDirectory()`) and network sessions (`requests.Session()`).

```quiz
- q: What does `with` guarantee?
  options: ["The code runs faster", "Clean-up runs when the block ends, even after an error", "No errors happen", "The file is created"]
  answer: 1
- q: In a @contextmanager function, where does the with-block body run?
  options: ["Before the function", "At the yield", "After return", "In a new thread"]
  answer: 1
- q: What does returning True from __exit__ do?
  options: ["Re-raises the error", "Swallows the error so the program continues", "Closes the file", "Nothing"]
  answer: 1
```

# Logging {#logging}

`print()` is fine while you learn. Real programs use **logging**: every message has a **level**, a timestamp and a source, and you choose where it goes (screen, file, a log service) without changing the code that writes it.

```python run
import logging

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)-8s %(name)s: %(message)s",
    datefmt="%H:%M:%S",
    force=True,
)
log = logging.getLogger("payments")

log.debug("not shown: below the INFO level")
log.info("checkout started for order %s", 1042)
log.warning("retrying EcoCash request (attempt %d)", 2)
log.error("payment failed for order %s", 1042)
```

## Levels

| Level | Use for |
|---|---|
| `DEBUG` | detail for finding a bug |
| `INFO` | normal events: started, finished, user signed in |
| `WARNING` | something odd, but the program carried on |
| `ERROR` | an operation failed |
| `CRITICAL` | the program can't continue |

In development you show `DEBUG`; in production you usually show `INFO` and above.

## Log the error with its traceback

```python run
import logging
logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s", force=True)
log = logging.getLogger("import")

rows = ["12", "x", "30"]
total = 0
for r in rows:
    try:
        total += int(r)
    except ValueError:
        log.exception("bad row %r, skipped", r)    # logs at ERROR and adds the traceback
print("total", total)
```

## Good habits

- One logger per module: `log = logging.getLogger(__name__)`.
- Pass values as arguments (`log.info("order %s", order_id)`), not f-strings, so formatting only happens if the message is shown.
- **Never log passwords, tokens or full card numbers.**
- Configure logging once, at the start of the program, not inside library code.

```quiz
- q: Which level is right for "payment failed"?
  options: ["DEBUG", "INFO", "ERROR", "CRITICAL"]
  answer: 2
- q: What does log.exception() add?
  options: ["A sound", "The traceback of the current error", "A new file", "Colours"]
  answer: 1
- q: What should never appear in logs?
  options: ["Order numbers", "Timestamps", "Passwords and API tokens", "Error messages"]
  answer: 2
```

# Testing with pytest {#testing}

A **test** is code that runs your code and checks the answer. Tests let you change things without fear: if you break something, a test fails straight away.

## Plain asserts are already tests

```python run
def zesa_bill(units: int) -> float:
    first = min(units, 50) * 0.05
    rest = max(units - 50, 0) * 0.10
    return round(first + rest, 2)

def test_small_use():
    assert zesa_bill(20) == 1.0

def test_crosses_the_band():
    assert zesa_bill(70) == 4.5

def test_zero():
    assert zesa_bill(0) == 0

for t in [test_small_use, test_crosses_the_band, test_zero]:
    t()
    print("passed", t.__name__)
```

## pytest finds and runs them for you

Put tests in files named `test_*.py`, with functions named `test_*`:

```text
market-tracker/
├── tracker.py
└── tests/
    └── test_tracker.py
```

```python
# tests/test_tracker.py
import pytest
from tracker import zesa_bill, to_number

def test_crosses_the_band():
    assert zesa_bill(70) == 4.5

@pytest.mark.parametrize("units, expected", [(0, 0), (50, 2.5), (51, 2.6), (100, 7.5)])
def test_many_cases(units, expected):
    assert zesa_bill(units) == expected

def test_rejects_bad_text():
    with pytest.raises(ValueError):
        to_number("twelve")
```

```bash
python -m pip install pytest
python -m pytest          # finds and runs every test
python -m pytest -k band  # only tests with "band" in the name
```

```text
tests/test_tracker.py ......                         [100%]
6 passed in 0.02s
```

## Fixtures: shared set-up

```python
@pytest.fixture
def prices():
    return {"Mbare": {"tomatoes": 1.0}, "Sakubva": {"tomatoes": 0.9}}

def test_cheapest(prices):           # pytest passes the fixture in by name
    assert cheapest(prices, "tomatoes") == "Sakubva"
```

## What to test

- The **normal** case, the **edges** (0, empty, exactly on a boundary) and the **errors**.
- One behaviour per test, with a name that says what should happen.
- When you fix a bug, first write a test that fails because of it.

```quiz
- q: Which file name will pytest pick up?
  options: ["tests.txt", "test_prices.py", "prices_check.py", "TEST.PY"]
  answer: 1
- q: What does @pytest.mark.parametrize do?
  options: ["Runs the same test with several inputs", "Skips the test", "Makes the test faster", "Hides the output"]
  answer: 0
- q: How do you check that a function raises ValueError?
  options: ["assert ValueError", "with pytest.raises(ValueError):", "try: ... except: pass", "pytest.error(ValueError)"]
  answer: 1
```

# SQLite Databases {#sqlite}

When data outgrows a CSV file (thousands of rows, several tables, many lookups), store it in a **database**. Python includes **SQLite**: a full SQL database in a single file, with nothing to install.

```python run title="Create, insert, query"
import sqlite3

con = sqlite3.connect(":memory:")          # use a file name like "school.db" to keep it
con.row_factory = sqlite3.Row              # rows behave like dictionaries

con.execute("""
    CREATE TABLE learners (
        id    INTEGER PRIMARY KEY,
        name  TEXT NOT NULL,
        city  TEXT NOT NULL,
        score INTEGER NOT NULL
    )
""")

rows = [("Rudo", "Harare", 82), ("Tendai", "Bulawayo", 91), ("Nyasha", "Harare", 67), ("Farai", "Gweru", 74)]
with con:                                  # commits on success, rolls back on error
    con.executemany("INSERT INTO learners (name, city, score) VALUES (?, ?, ?)", rows)

for r in con.execute("SELECT name, score FROM learners WHERE score >= ? ORDER BY score DESC", (70,)):
    print(r["name"], r["score"])

for r in con.execute("SELECT city, COUNT(*) AS n, ROUND(AVG(score), 1) AS avg FROM learners GROUP BY city ORDER BY avg DESC"):
    print(dict(r))
```

## Always use placeholders

```python run
import sqlite3
con = sqlite3.connect(":memory:")
con.execute("CREATE TABLE users (name TEXT)")
con.execute("INSERT INTO users VALUES ('Rudo')")

typed_by_user = "Rudo' OR '1'='1"

# WRONG: building SQL with an f-string lets the input change the query (SQL injection)
unsafe = f"SELECT COUNT(*) FROM users WHERE name = '{typed_by_user}'"
print("unsafe query matched:", con.execute(unsafe).fetchone()[0])

# RIGHT: the ? placeholder sends the value separately, so it can only ever be a value
print("safe query matched:", con.execute("SELECT COUNT(*) FROM users WHERE name = ?", (typed_by_user,)).fetchone()[0])
```

The unsafe query matched a row even though nobody is called that. With `?` the input is always treated as data. This is one of the most important habits in all of programming.

## Updating and deleting

```python run
import sqlite3
con = sqlite3.connect(":memory:")
con.execute("CREATE TABLE stock (item TEXT PRIMARY KEY, qty INTEGER)")
with con:
    con.executemany("INSERT INTO stock VALUES (?, ?)", [("bread", 10), ("milk", 4)])
    con.execute("UPDATE stock SET qty = qty - ? WHERE item = ?", (3, "bread"))
    cur = con.execute("DELETE FROM stock WHERE qty < ?", (5,))
    print("deleted", cur.rowcount, "row(s)")
print(con.execute("SELECT * FROM stock").fetchall())
```

To learn SQL itself in depth, take the [SQL track](/learn/sql).

````challenge
id: py-sqlite-top-per-city
title: Best learner in each city
difficulty: medium
prompt: |
  Write `top_per_city(rows)` where `rows` is a list of `(name, city, score)` tuples.

  Load them into an in-memory SQLite table, then use SQL to return a list of `(city, name, score)` tuples: the highest-scoring learner in each city, ordered by city name. Use `?` placeholders for the inserts.
starter: |
  import sqlite3

  def top_per_city(rows):
      con = sqlite3.connect(":memory:")
      # create a table, insert rows, query
      pass

  print(top_per_city([("Rudo", "Harare", 82), ("Nyasha", "Harare", 67), ("Farai", "Gweru", 74)]))
tests: |
  rows = [("Rudo", "Harare", 82), ("Tendai", "Bulawayo", 91), ("Nyasha", "Harare", 67), ("Farai", "Gweru", 74), ("Chipo", "Bulawayo", 88)]
  assert top_per_city(rows) == [("Bulawayo", "Tendai", 91), ("Gweru", "Farai", 74), ("Harare", "Rudo", 82)], top_per_city(rows)
  assert top_per_city([("O'Brien", "Mutare", 50)]) == [("Mutare", "O'Brien", 50)]
````

```quiz
- q: What does `with con:` do for a sqlite3 connection?
  options: ["Closes the database", "Commits if the block succeeds, rolls back if it fails", "Makes queries faster", "Creates tables"]
  answer: 1
- q: Why use ? placeholders instead of f-strings in SQL?
  options: ["They're shorter", "They stop input from changing the query (SQL injection)", "SQLite requires them", "They sort results"]
  answer: 1
- q: What does ":memory:" mean as a database name?
  options: ["A file called memory", "A temporary database that lives only while the program runs", "The computer's RAM settings", "An error"]
  answer: 1
```

# Command-line Programs {#cli}

Turn a script into a proper tool that others run from the terminal with options: `python report.py results.csv --subject Maths --top 3`.

## sys.argv: the raw arguments

```python
# hello.py
import sys
print(sys.argv)          # python hello.py Rudo 3  ->  ['hello.py', 'Rudo', '3']
```

## argparse: options, help and errors for free

```python run title="A report tool"
import argparse

def build_parser():
    p = argparse.ArgumentParser(description="Summarise exam results from a CSV file.")
    p.add_argument("file", help="CSV file with name,subject,mark columns")
    p.add_argument("--subject", help="only include this subject")
    p.add_argument("--top", type=int, default=5, help="how many learners to show (default 5)")
    p.add_argument("-v", "--verbose", action="store_true", help="show extra detail")
    return p

# In a real script: args = build_parser().parse_args()
# Here we pass the words a user would type, so you can see what argparse does:
args = build_parser().parse_args(["results.csv", "--subject", "Maths", "--top", "3", "-v"])
print(args.file, args.subject, args.top, args.verbose)
print(type(args.top))

build_parser().print_help()
```

`argparse` converts types (`type=int`), fills defaults, writes the `--help` text, and prints a clear error if someone types `--top many`.

## The main guard

```python
def main() -> int:
    args = build_parser().parse_args()
    ...
    return 0                 # 0 means success to the shell

if __name__ == "__main__":   # run only when executed, not when imported by a test
    raise SystemExit(main())
```

The guard means other files (and your tests) can `import report` and reuse its functions without the program running.

## Reading from standard input

```python
import sys
for line in sys.stdin:             # cat names.txt | python count.py
    print(line.strip().upper())
```

```quiz
- q: What does `type=int` in add_argument do?
  options: ["Documents the type", "Converts the typed text to an int, or shows an error", "Makes it optional", "Limits it to 1 digit"]
  answer: 1
- q: Why use `if __name__ == "__main__":`?
  options: ["It's required by Python", "So the program runs only when executed directly, not when imported", "To make it faster", "To hide the code"]
  answer: 1
- q: What does action="store_true" make?
  options: ["A required option", "A flag that is True when given and False otherwise", "A list", "A number"]
  answer: 1
```

# Working with Web APIs {#web-apis}

An **API** lets your program ask another service for data or to do something: weather, exchange rates, payments, an AI model. Most web APIs speak **HTTP** and reply in **JSON**.

## An API call, step by step

```python
import requests

response = requests.get(
    "https://api.example.com/v1/rates",
    params={"base": "USD", "symbols": "ZWG,ZAR"},   # becomes ?base=USD&symbols=ZWG,ZAR
    headers={"Accept": "application/json"},
    timeout=10,                                     # never wait forever
)
response.raise_for_status()      # turn 4xx/5xx into an exception
data = response.json()           # JSON text -> Python dict
print(data["rates"]["ZAR"])
```

```bash
python -m pip install requests
```

## Status codes

| Code | Means |
|---|---|
| 200 OK, 201 Created | success |
| 400 Bad Request | your request is wrong |
| 401 / 403 | not signed in / not allowed |
| 404 Not Found | wrong address or ID |
| 429 Too Many Requests | slow down (rate limit) |
| 500–599 | the server failed; maybe try again later |

## Sending data

```python
response = requests.post(
    "https://api.example.com/v1/orders",
    json={"item": "maize meal", "qty": 2},              # sends JSON
    headers={"Authorization": f"Bearer {api_key}"},
    timeout=10,
)
```

## Keys and retries

```python
import os, time
import requests

api_key = os.environ["RATES_API_KEY"]      # from the environment, never written in the code

def get_with_retry(url, tries=3):
    for attempt in range(1, tries + 1):
        try:
            r = requests.get(url, headers={"Authorization": f"Bearer {api_key}"}, timeout=10)
            if r.status_code == 429 or r.status_code >= 500:
                raise requests.HTTPError(f"retryable {r.status_code}")
            r.raise_for_status()
            return r.json()
        except (requests.ConnectionError, requests.Timeout, requests.HTTPError):
            if attempt == tries:
                raise
            time.sleep(2 ** attempt)           # wait 2, 4, 8 seconds: exponential backoff
```

## Working with the JSON you get back

Here's a typical response, already turned into Python with `json.loads`, so you can practise without a network:

```python run
import json

body = """
{
  "city": "Harare",
  "days": [
    {"date": "2026-12-28", "max_c": 27, "rain_mm": 12.4},
    {"date": "2026-12-29", "max_c": 25, "rain_mm": 30.1},
    {"date": "2026-12-30", "max_c": 29, "rain_mm": 0.0}
  ]
}
"""
data = json.loads(body)
wet = [d["date"] for d in data["days"] if d["rain_mm"] > 10]
hottest = max(data["days"], key=lambda d: d["max_c"])
print(data["city"], "wet days:", wet)
print("hottest:", hottest["date"], hottest["max_c"], "°C")
```

The [LLM APIs](/learn/llm-apis) and [Backend](/learn/backend) tracks build on exactly this.

```quiz
- q: Why always pass timeout= to requests?
  options: ["It's faster", "So your program can't hang forever on a slow server", "It's required", "To retry automatically"]
  answer: 1
- q: What does response.raise_for_status() do?
  options: ["Prints the status", "Raises an exception for 4xx and 5xx responses", "Retries the request", "Converts to JSON"]
  answer: 1
- q: Where should an API key come from?
  options: ["Written in the code", "An environment variable or secret store", "The URL", "A comment"]
  answer: 1
- q: A 429 response means…
  options: ["Success", "Not found", "Too many requests; slow down", "Server crashed"]
  answer: 2
```

# Project: Market Price Tracker {#project}

Let's combine everything into a small but real program: a tracker for prices at different markets.

```python run title="Market price tracker"
from statistics import mean

prices = {
    "Mbare": {"tomatoes": 1.00, "onions": 1.50, "maize meal": 8.50},
    "Bulawayo Market": {"tomatoes": 1.20, "onions": 1.30, "maize meal": 8.00},
    "Sakubva": {"tomatoes": 0.90, "onions": 1.60, "maize meal": 8.80},
}

def cheapest(item):
    market = min(prices, key=lambda m: prices[m][item])
    return market, prices[market][item]

def average_price(item):
    return round(mean(p[item] for p in prices.values()), 2)

for item in ["tomatoes", "onions", "maize meal"]:
    market, price = cheapest(item)
    print(f"{item.title():12} cheapest at {market:16} ${price:.2f} (avg ${average_price(item):.2f})")
```

## Your turn

Extend the project in the challenge below.

````challenge
id: py-project-basket
title: Cheapest basket
difficulty: hard
prompt: |
  Using the same `prices` structure, write `basket_cost(prices, market, shopping)` where `shopping` is a dict of item → quantity. Return the total cost at that market, rounded to 2 decimals.

  Then write `best_market(prices, shopping)` that returns the **name** of the market with the lowest total.
starter: |
  prices = {
      "Mbare": {"tomatoes": 1.00, "onions": 1.50, "maize meal": 8.50},
      "Bulawayo Market": {"tomatoes": 1.20, "onions": 1.30, "maize meal": 8.00},
      "Sakubva": {"tomatoes": 0.90, "onions": 1.60, "maize meal": 8.80},
  }

  def basket_cost(prices, market, shopping):
      pass

  def best_market(prices, shopping):
      pass

  print(best_market(prices, {"tomatoes": 2, "maize meal": 1}))
tests: |
  shop = {"tomatoes": 2, "maize meal": 1}
  assert basket_cost(prices, "Mbare", shop) == 10.5, f"Mbare basket should cost 10.5, got {basket_cost(prices, 'Mbare', shop)}"
  assert basket_cost(prices, "Bulawayo Market", shop) == 10.4
  assert best_market(prices, shop) == "Bulawayo Market"
  assert best_market(prices, {"onions": 3}) == "Bulawayo Market"
  assert best_market(prices, {"tomatoes": 10}) == "Sakubva"
````

# Project: School Results Report {#project-data}

This project uses many of the newer lessons together: **CSV**, **dataclasses**, **collections**, **sorting**, **formatting** and **testing**. You'll turn a raw export of marks into a clear report for a head teacher.

```python run title="School results report"
import csv
import io
from collections import defaultdict
from dataclasses import dataclass
from statistics import mean

EXPORT = """name,form,subject,mark
Rudo Moyo,Form 3,Maths,82
Rudo Moyo,Form 3,English,74
Tendai Ncube,Form 3,Maths,91
Tendai Ncube,Form 3,English,68
Nyasha Dube,Form 4,Maths,57
Nyasha Dube,Form 4,English,88
Farai Chikwanha,Form 4,Maths,43
Farai Chikwanha,Form 4,English,61
Chipo Sibanda,Form 4,Maths,95
Chipo Sibanda,Form 4,English,90
"""

@dataclass
class Mark:
    name: str
    form: str
    subject: str
    mark: int

def load(text: str) -> list[Mark]:
    return [Mark(r["name"], r["form"], r["subject"], int(r["mark"])) for r in csv.DictReader(io.StringIO(text))]

def grade(mark: int) -> str:
    for cutoff, letter in [(75, "A"), (65, "B"), (50, "C"), (40, "D")]:
        if mark >= cutoff:
            return letter
    return "U"

marks = load(EXPORT)

print("Subject averages")
by_subject = defaultdict(list)
for m in marks:
    by_subject[m.subject].append(m.mark)
for subject, ms in sorted(by_subject.items()):
    print(f"  {subject:<8} {mean(ms):5.1f}   highest {max(ms)}")

print("\nLearners (best average first)")
by_learner = defaultdict(list)
for m in marks:
    by_learner[(m.name, m.form)].append(m.mark)
ranked = sorted(by_learner.items(), key=lambda kv: -mean(kv[1]))
for (name, form), ms in ranked:
    print(f"  {name:<16} {form:<7} {mean(ms):5.1f}  grades {' '.join(grade(x) for x in ms)}")

print("\nNeeds support (any mark under 50)")
for m in sorted((m for m in marks if m.mark < 50), key=lambda m: m.mark):
    print(f"  {m.name} – {m.subject} {m.mark}")
```

## Your turn

Make it yours, in this order:

1. Add a **Science** column of marks to the export and check the report still works.
2. Add **form averages** (Form 3 vs Form 4).
3. Write the learner table to `report.csv` with `csv.DictWriter`.
4. Put `load`, `grade` and the summaries in functions, and write **pytest tests** for `grade` (try 75, 74, 40 and 39).
5. Turn it into a **command-line tool** with `argparse`: `python report.py export.csv --form "Form 4"`.

````challenge
id: py-project-grade-bands
title: Grade bands
difficulty: easy
prompt: |
  Write `grade_counts(marks)` that takes a list of integer marks and returns a dict counting how many fall in each grade:

  - A: 75 and above
  - B: 65–74
  - C: 50–64
  - D: 40–49
  - U: below 40

  Every grade must appear in the result, even when its count is 0, in the order A, B, C, D, U.
starter: |
  def grade_counts(marks):
      pass

  print(grade_counts([82, 74, 91, 68, 57, 88, 43, 61, 95, 90]))
tests: |
  r = grade_counts([82, 74, 91, 68, 57, 88, 43, 61, 95, 90])
  assert r == {"A": 5, "B": 2, "C": 2, "D": 1, "U": 0}, r
  assert list(r) == ["A", "B", "C", "D", "U"]
  assert grade_counts([]) == {"A": 0, "B": 0, "C": 0, "D": 0, "U": 0}
  assert grade_counts([75, 65, 50, 40, 39]) == {"A": 1, "B": 1, "C": 1, "D": 1, "U": 1}
````

# Next Steps {#next-steps}

You now know the core of Python. Here is where to go next, depending on your goals:

| If you want to… | Take this track |
|---|---|
| Analyse data and make charts | [Data Science](/learn/data-science) |
| Build web APIs | [Backend Engineering](/learn/backend) |
| Store data properly | [SQL](/learn/sql) |
| Get into AI | [AI Fundamentals](/learn/ai-fundamentals) → [Machine Learning](/learn/machine-learning) |
| Build with LLMs | [LLM APIs](/learn/llm-apis) → [RAG](/learn/rag) → [AI Agents](/learn/ai-agents) |
| Share your code | [Git & GitHub](/learn/git) |
| Go deeper on functions, decorators and async | [Python Functions in Depth](/learn/python-functions) |
| Automate servers and cloud | [Terraform](/learn/terraform) → [Deployment & DevOps](/learn/deployment) |

## Practise every day

- Solve one small problem a day (try the **Exercises** page).
- Rebuild something you use: a timetable, a quiz, a budget tracker.
- Read other people's code on GitHub.
- When stuck, ask **Coach Zuva** for a hint — but try first!

When you have finished most lessons, take the **Python certification exam** from the track page to earn a certificate you can add to your CV.

```quiz
- q: Which data structure stores key–value pairs?
  options: ["list", "tuple", "dict", "set"]
  answer: 2
- q: What keyword defines a function?
  options: ["func", "def", "function", "lambda"]
  answer: 1
- q: What does `len([1, 2, 3])` return?
  options: ["2", "3", "6", "[1, 2, 3]"]
  answer: 1
- q: Which loop is best when you know you want to go through every item in a list?
  options: ["while", "for", "repeat", "do-while"]
  answer: 1
- q: What does `"Harare"[1:3]` give?
  options: ['"Ha"', '"ar"', '"arar"', '"Har"']
  answer: 1
```

```exam
- q: "What is the output of `print(type(3.0).__name__)`?"
  options: ["int", "float", "str", "double"]
  answer: 1
- q: "Which method adds an item to the end of a list?"
  options: ["add()", "push()", "append()", "insert_end()"]
  answer: 2
- q: "What does `\"zim\".upper()` return?"
  options: ["\"Zim\"", "\"ZIM\"", "\"zim\"", "An error"]
  answer: 1
- q: "Which keyword handles an exception?"
  options: ["catch", "except", "rescue", "handle"]
  answer: 1
- q: "What does `range(2, 8, 2)` produce?"
  options: ["2, 4, 6", "2, 4, 6, 8", "2, 8", "0, 2, 4, 6"]
  answer: 0
- q: "What does `f\"{1234.5:,.2f}\"` show?"
  options: ["1234.50", "1,234.50", "1,234.5", "1234.5"]
  answer: 1
  explain: "The comma adds thousands separators, .2f gives two decimals."
- q: "Which call sorts learners by score, highest first?"
  options: ["sorted(learners)", "sorted(learners, key=lambda l: l[\"score\"], reverse=True)", "learners.sort(score)", "max(learners)"]
  answer: 1
- q: "Which line of a traceback names the kind of error?"
  options: ["The first", "The last", "The middle", "None"]
  answer: 1
- q: "Why use a virtual environment?"
  options: ["To make Python faster", "So each project has its own packages and versions", "To hide code", "It is required to run scripts"]
  answer: 1
- q: "What does `Path(\"a\") / \"b.txt\"` give?"
  options: ["A division error", "The path a/b.txt", "The text a/b.txt only on Windows", "Two files"]
  answer: 1
- q: "What type are the values from csv.DictReader?"
  options: ["Numbers where possible", "Always strings", "Lists", "Bytes"]
  answer: 1
  explain: "Convert numbers yourself with int() or float()."
- q: "Why use field(default_factory=list) in a dataclass?"
  options: ["It is faster", "So each object gets its own new list", "Lists are not allowed otherwise", "To make it private"]
  answer: 1
- q: "Which method controls what print(obj) shows?"
  options: ["__str__", "__len__", "__eq__", "__init__"]
  answer: 0
- q: "What does Counter(\"banana\")[\"a\"] return?"
  options: ["1", "2", "3", "0"]
  answer: 2
- q: "Before itertools.groupby you should usually\u2026"
  options: ["Reverse the list", "Sort by the grouping key", "Convert to a set", "Nothing"]
  answer: 1
  explain: "groupby only groups neighbouring items."
- q: "What does the regex `\\d{4}` match?"
  options: ["Four letters d", "Exactly four digits", "Up to four digits", "Any four characters"]
  answer: 1
- q: "What does a `with` block guarantee?"
  options: ["Faster code", "Clean-up runs even if an error happens", "No errors", "A new file"]
  answer: 1
- q: "Which logging level suits \"payment failed\"?"
  options: ["DEBUG", "INFO", "ERROR", "CRITICAL"]
  answer: 2
- q: "Which file name will pytest collect?"
  options: ["prices.py", "test_prices.py", "prices_test.txt", "TESTS"]
  answer: 1
- q: "Why use ? placeholders in sqlite3 queries?"
  options: ["They are shorter", "They stop input from changing the query (SQL injection)", "SQLite has no other way", "They sort results"]
  answer: 1
- q: "What does `if __name__ == \"__main__\":` do?"
  options: ["Runs code only when the file is executed directly", "Imports main", "Defines a class", "Starts a server"]
  answer: 0
- q: "Why always pass timeout= to requests.get?"
  options: ["It's required", "So the program can't hang forever on a slow server", "It retries", "It caches"]
  answer: 1
```
