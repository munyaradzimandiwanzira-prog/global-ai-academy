---
id: terraform
title: Terraform & Infrastructure as Code
short: TERRAFORM
category: cloud
level: intermediate
language: hcl
color: "#7B42BC"
icon: "🏗️"
order: 63
summary: Describe servers, networks, databases and DNS as code, then create, change and destroy them safely. Projects and folders, providers, resources, variables, state, modules, environments, configuration, CI/CD and testing.
tags: [terraform, infrastructure as code, iac, devops, hcl, modules, cloud, aws, opentofu]
---

# What Terraform Is For {#intro}

Clicking around a cloud console works for one server. It falls apart when you need the same setup for **development, staging and production**, when a teammate asks "what changed?", or when you have to rebuild everything after a mistake.

**Terraform** lets you describe infrastructure (servers, networks, databases, storage buckets, DNS records, user permissions) in text files. Terraform compares what the files describe with what really exists, shows you a **plan** of the changes, and only then makes them. This is called **Infrastructure as Code (IaC)**.

| Without IaC | With Terraform |
|---|---|
| Steps live in someone's head or a wiki page | Steps live in files in Git |
| Every environment drifts a little differently | Dev, staging and prod come from the same code |
| "Who opened this port?" | `git log` shows who, when and why |
| Rebuilding takes days | `terraform apply` rebuilds it |
| Changes go straight to production | You review a plan before anything changes |

## Declarative, not step by step

You don't write "create a bucket, then add a rule". You write **what should exist**, and Terraform works out the steps. Run it twice and nothing happens the second time, because reality already matches. That property is called being **idempotent**.

```sketch
title: "The Terraform loop"
caption: "You write the desired state, Terraform plans the difference against real infrastructure, you review it, and apply makes it real and records it in state."
cellW: 180
nodes:
  - id: code
    label: "Write .tf files"
    col: 0
    row: 0
    shape: doc
    tone: sky
  - id: init
    label: "init"
    col: 1.2
    row: 0
    shape: pill
    sub: "download providers"
  - id: plan
    label: "plan"
    col: 2.4
    row: 0
    shape: diamond
    tone: gold
    sub: "what will change?"
  - id: apply
    label: "apply"
    col: 3.6
    row: 0
    shape: pill
    tone: teal
  - id: cloud
    label: "Real infrastructure"
    col: 3.6
    row: 1.3
    shape: round
    tone: grape
  - id: state
    label: "State file"
    col: 2.4
    row: 1.3
    shape: db
edges:
  - from: code
    to: init
  - from: init
    to: plan
  - from: plan
    to: apply
    label: "approved"
  - from: apply
    to: cloud
  - from: apply
    to: state
  - from: state
    to: plan
    label: "compared"
```

## What Terraform works with

Terraform talks to almost anything that has an API, through plug-ins called **providers**: AWS, Azure, Google Cloud, Cloudflare, GitHub, Kubernetes, Datadog, even your DNS registrar. Thousands are listed on the [Terraform Registry](https://registry.terraform.io).

## Terraform and OpenTofu

Terraform is made by HashiCorp (now part of IBM). In 2023 its licence changed from open source to the Business Source Licence. A community fork called **OpenTofu**, run by the Linux Foundation, stayed open source. The language and commands are almost the same (`tofu plan` instead of `terraform plan`), so everything in this course applies to both.

```quiz
- q: What does Infrastructure as Code mean?
  options: ["Writing apps that run on servers", "Describing infrastructure in files that a tool creates and updates", "Coding inside a cloud console", "A programming language for hardware"]
  answer: 1
  explain: The files are the source of truth; Terraform makes reality match them.
- q: Why is Terraform called declarative?
  options: ["You list the steps in order", "You describe the end result and Terraform works out the steps", "It declares variables", "It only reads infrastructure"]
  answer: 1
- q: What happens if you apply the same unchanged configuration twice?
  options: ["Everything is created twice", "Nothing changes the second time", "Terraform deletes everything", "It fails"]
  answer: 1
  explain: Reality already matches the code, so the plan is empty. That is idempotence.
```

# Install and Your First Project {#get-started}

## Install Terraform

```bash
# macOS (Homebrew)
brew tap hashicorp/tap
brew install hashicorp/tap/terraform

# Windows (winget)
winget install Hashicorp.Terraform

# Ubuntu / Debian: add HashiCorp's apt repository first (see developer.hashicorp.com/terraform/install)
sudo apt-get install terraform

terraform version
```

Install the **HashiCorp Terraform** extension in VS Code for highlighting, autocomplete and formatting on save.

## A first project that needs no cloud account

Make an empty folder. Everything in a folder's `.tf` files is one **configuration**, and the folder you run commands in is the **root module**.

```hcl
# main.tf
terraform {
  required_version = ">= 1.11"

  required_providers {
    local = {
      source  = "hashicorp/local"
      version = "~> 2.5"
    }
  }
}

resource "local_file" "welcome" {
  filename = "${path.module}/welcome.txt"
  content  = "Mhoroi! This file was created by Terraform.\n"
}
```

`local_file` is a real resource from the `local` provider: it creates a file on your computer. It's the safest way to learn the workflow.

## The four commands

```bash
terraform init      # download the providers listed in required_providers
terraform plan      # show what would change, change nothing
terraform apply     # show the plan again, ask "yes", then make the changes
terraform destroy   # remove everything this configuration manages
```

`plan` output uses symbols you'll read every day:

```text
Terraform will perform the following actions:

  # local_file.welcome will be created
  + resource "local_file" "welcome" {
      + content  = "Mhoroi! This file was created by Terraform.\n"
      + filename = "./welcome.txt"
      + id       = (known after apply)
    }

Plan: 1 to add, 0 to change, 0 to destroy.
```

| Symbol | Meaning |
|---|---|
| `+` | create |
| `~` | update in place |
| `-` | destroy |
| `-/+` | destroy and re-create (replace) — read these carefully |
| `<=` | read (a data source) |

Now edit `content`, run `terraform plan` again, and you'll see `~ update in place`. Delete `welcome.txt` by hand and plan again: Terraform notices the file is missing and offers to create it. That's **drift detection**.

## What init created

```text
.terraform/              # downloaded providers (never commit)
.terraform.lock.hcl      # exact provider versions and checksums (DO commit)
terraform.tfstate        # what Terraform created (never commit; see the State lesson)
```

```exercise
prompt: Complete the command that previews changes without making any.
lang: bash
code: |
  terraform ___
answers: [plan]
```

```quiz
- q: Which command downloads providers?
  options: ["terraform plan", "terraform init", "terraform get-providers", "terraform apply"]
  answer: 1
- q: In a plan, what does -/+ mean?
  options: ["Update in place", "The resource will be destroyed and re-created", "Nothing", "Read only"]
  answer: 1
  explain: Replacement can mean downtime or data loss, so always check why it happens.
- q: Which file should be committed to Git?
  options: [".terraform/", "terraform.tfstate", ".terraform.lock.hcl", "crash.log"]
  answer: 2
  explain: The lock file pins provider versions so everyone and CI use the same ones.
```

# HCL: The Language {#hcl}

Terraform files are written in **HCL** (HashiCorp Configuration Language). It is made of **blocks**, **arguments** and **expressions**.

```hcl
# A block has a type, zero or more labels, and a body in braces.
resource "aws_s3_bucket" "photos" {   # type = resource, labels = "aws_s3_bucket", "photos"
  bucket = "skuru-learner-photos"     # an argument: name = expression

  tags = {                            # a map
    project = "skuru"
    owner   = "platform-team"
  }
}
```

## Types

| Type | Example |
|---|---|
| string | `"harare"` |
| number | `3`, `0.5` |
| bool | `true`, `false` |
| list | `["a", "b", "c"]` |
| map | `{ env = "dev", team = "data" }` |
| object | `{ name = string, size = number }` (in type definitions) |
| null | `null` means "not set; use the default" |

## Strings

```hcl
locals {
  env      = "dev"
  name     = "skuru-${local.env}-uploads"     # interpolation
  greeting = upper("mhoroi")                  # a built-in function call
  policy   = <<-EOT
    Multi-line text, such as a script or a JSON policy.
    Leading spaces are trimmed because of the "-" in <<-.
  EOT
}
```

## Comments and formatting

```hcl
# single-line comment
// also a single-line comment
/* a block
   comment */
```

Run `terraform fmt -recursive` before every commit. It lines up `=` signs and fixes indentation, so reviews show real changes, not spacing.

```exercise
prompt: Fill in the interpolation so the bucket name becomes "skuru-prod-logs" when var.env is "prod".
lang: hcl
code: |
  bucket = "skuru-___-logs"
answers: ["${var.env}"]
```

```quiz
- q: In `resource "aws_instance" "web" { ... }`, what is "web"?
  options: ["The provider", "The resource type", "The local name you use to refer to it", "The server's hostname"]
  answer: 2
  explain: You refer to it elsewhere as aws_instance.web.
- q: What does `terraform fmt` do?
  options: ["Deletes unused files", "Rewrites files in the standard style", "Formats your disk", "Validates provider credentials"]
  answer: 1
```

# Providers {#providers}

A **provider** is a plug-in that knows one platform's API. You declare which providers you need and which versions you accept, then configure them.

```hcl
terraform {
  required_version = ">= 1.11"

  required_providers {
    aws = {
      source  = "hashicorp/aws"     # <namespace>/<name> on the registry
      version = "~> 6.0"            # any 6.x, never 7.0
    }
    cloudflare = {
      source  = "cloudflare/cloudflare"
      version = "~> 5.0"
    }
  }
}

provider "aws" {
  region = "af-south-1"   # Cape Town, the closest AWS region to Zimbabwe
}
```

## Version constraints

| Constraint | Means |
|---|---|
| `= 6.2.0` | exactly this version |
| `>= 6.0` | this or newer (risky: a future 7.0 may break you) |
| `~> 6.2` | `>= 6.2` and `< 7.0` |
| `~> 6.2.1` | `>= 6.2.1` and `< 6.3.0` |

Use `~>` with the major version you tested. `.terraform.lock.hcl` then records the exact version chosen, and `terraform init -upgrade` moves to a newer one when you decide to.

## Credentials never go in the code

Providers read credentials from the environment or the platform's standard config:

```bash
# AWS: a named profile from ~/.aws/credentials, or environment variables
export AWS_PROFILE=skuru-dev

# Cloudflare
export CLOUDFLARE_API_TOKEN="..."   # set in your shell or CI secrets, never in a .tf file
```

## Two copies of one provider (aliases)

```hcl
provider "aws" {
  region = "af-south-1"
}

provider "aws" {
  alias  = "europe"
  region = "eu-west-1"
}

resource "aws_s3_bucket" "backup" {
  provider = aws.europe          # this bucket goes to Ireland
  bucket   = "skuru-backups-eu"
}
```

```quiz
- q: What does `version = "~> 6.0"` allow?
  options: ["Only 6.0.0", "Any version from 6.0 up to but not including 7.0", "Any version at all", "Versions below 6.0"]
  answer: 1
- q: Where should a provider's API token live?
  options: ["In provider.tf", "In an environment variable or a secret store", "In terraform.tfvars committed to Git", "In the resource name"]
  answer: 1
- q: Why use a provider alias?
  options: ["To rename a provider", "To use the same provider with two configurations, like two regions", "To speed up init", "To hide credentials"]
  answer: 1
```

# Resources and Dependencies {#resources}

A **resource** is one thing Terraform manages. Its **address** is `TYPE.NAME`, for example `aws_s3_bucket.photos`. You read its attributes with `TYPE.NAME.ATTRIBUTE`.

```hcl
resource "aws_s3_bucket" "site" {
  bucket = "skuru-docs-site"
}

resource "aws_s3_bucket_versioning" "site" {
  bucket = aws_s3_bucket.site.id          # a reference creates a dependency
  versioning_configuration {
    status = "Enabled"
  }
}
```

## Dependencies are a graph

Because the versioning block refers to `aws_s3_bucket.site.id`, Terraform knows to create the bucket first. It builds a **dependency graph** and creates independent resources in parallel. You rarely write the order yourself.

```sketch
title: "Terraform builds a dependency graph"
caption: "References between resources become edges. Terraform creates in dependency order and runs independent branches at the same time."
cellW: 175
nodes:
  - id: vpc
    label: "VPC"
    col: 0
    row: 0.6
    shape: round
    tone: sky
    sub: "aws_vpc.main"
  - id: sub
    label: "Subnet"
    col: 1.3
    row: 0
    shape: round
    sub: "aws_subnet.app"
  - id: sg
    label: "Security group"
    col: 1.3
    row: 1.2
    shape: round
    sub: "…security_group.web"
  - id: vm
    label: "Server"
    col: 2.6
    row: 0.6
    shape: round
    tone: teal
    sub: "aws_instance.web"
  - id: dns
    label: "DNS record"
    col: 4
    row: 0.6
    shape: round
    tone: gold
    sub: "cloudflare_dns_record"
edges:
  - from: vpc
    to: sub
  - from: vpc
    to: sg
  - from: sub
    to: vm
  - from: sg
    to: vm
  - from: vm
    to: dns
```

When there's a dependency Terraform can't see (for example, an app that needs a policy to exist first), add `depends_on = [aws_iam_role_policy.app]`. Use it sparingly.

## Many copies: count and for_each

```hcl
variable "teams" {
  default = ["data", "web", "ml"]
}

# for_each: one bucket per team, addressed by key — the safe default
resource "aws_s3_bucket" "team" {
  for_each = toset(var.teams)
  bucket   = "skuru-${each.key}-scratch"
}
# Addresses: aws_s3_bucket.team["data"], aws_s3_bucket.team["web"], ...

# count: numbered copies — fine for identical things
resource "aws_instance" "worker" {
  count         = 3
  ami           = "ami-0123456789abcdef0"
  instance_type = "t3.micro"
  tags          = { Name = "worker-${count.index}" }
}
```

Prefer `for_each` for anything with a name. With `count`, removing the first item shifts every index, and Terraform may replace resources you didn't mean to touch.

## lifecycle

```hcl
resource "aws_db_instance" "main" {
  # ...
  lifecycle {
    prevent_destroy       = true            # refuse any plan that would delete it
    create_before_destroy = true            # build the replacement first (less downtime)
    ignore_changes        = [tags["LastBackup"]]   # something else updates this tag
  }
}
```

````challenge
id: tf-dependency-order
title: Work out the apply order
difficulty: medium
prompt: |
  Terraform creates resources in dependency order. Write `apply_order(deps)` where `deps` maps each resource address to the list of addresses it references. Return a list with every resource after everything it depends on. When several resources are ready at the same time, put them in alphabetical order (so the answer is predictable).

  If there is a cycle, raise `ValueError("cycle")`. Terraform refuses cycles too.
starter: |
  def apply_order(deps):
      pass

  print(apply_order({
      "aws_vpc.main": [],
      "aws_subnet.app": ["aws_vpc.main"],
      "aws_instance.web": ["aws_subnet.app"],
  }))
tests: |
  assert apply_order({"a": [], "b": ["a"], "c": ["b"]}) == ["a", "b", "c"]
  graph = {
      "aws_vpc.main": [],
      "aws_subnet.app": ["aws_vpc.main"],
      "aws_security_group.web": ["aws_vpc.main"],
      "aws_instance.web": ["aws_subnet.app", "aws_security_group.web"],
      "cloudflare_dns_record.www": ["aws_instance.web"],
  }
  assert apply_order(graph) == ["aws_vpc.main", "aws_security_group.web", "aws_subnet.app", "aws_instance.web", "cloudflare_dns_record.www"], apply_order(graph)
  assert apply_order({"z": [], "y": [], "x": []}) == ["x", "y", "z"]
  try:
      apply_order({"a": ["b"], "b": ["a"]})
      assert False, "a cycle should raise ValueError"
  except ValueError:
      pass
````

```quiz
- q: How does Terraform know to create a subnet before the server inside it?
  options: ["Alphabetical order", "The server references the subnet's ID", "The order of the files", "You must always use depends_on"]
  answer: 1
- q: Why is for_each usually safer than count for named things?
  options: ["It's faster", "Each item has a stable key, so removing one doesn't shift the others", "count is deprecated", "for_each needs no provider"]
  answer: 1
- q: Which lifecycle setting stops a database being deleted by accident?
  options: ["create_before_destroy", "ignore_changes", "prevent_destroy", "replace_triggered_by"]
  answer: 2
```

# Variables {#variables}

**Input variables** make a configuration reusable: the same code builds dev and prod with different values.

```hcl
# variables.tf
variable "env" {
  description = "Which environment this is: dev, staging or prod."
  type        = string

  validation {
    condition     = contains(["dev", "staging", "prod"], var.env)
    error_message = "env must be dev, staging or prod."
  }
}

variable "instance_count" {
  description = "How many app servers to run."
  type        = number
  default     = 1
}

variable "allowed_ips" {
  description = "Networks allowed to reach the admin panel."
  type        = list(string)
  default     = []
}

variable "db" {
  description = "Database settings."
  type = object({
    size       = string
    storage_gb = number
    multi_az   = optional(bool, false)
  })
}

variable "db_password" {
  description = "Admin password for the database."
  type        = string
  sensitive   = true          # hidden in plan and apply output
}
```

Use a variable with `var.NAME`: `count = var.instance_count`.

## Ways to set a value

```bash
terraform apply -var="env=dev"                  # on the command line
terraform apply -var-file="envs/dev.tfvars"     # from a file you choose
export TF_VAR_db_password="..."                 # from an environment variable
```

```hcl
# terraform.tfvars, loaded automatically (so is any *.auto.tfvars)
env            = "dev"
instance_count = 2
db = {
  size       = "db.t4g.micro"
  storage_gb = 20
}
```

## Which value wins

When a variable is set in several places, Terraform uses the **last** one in this order:

1. The `default` in the variable block
2. `TF_VAR_` environment variables
3. `terraform.tfvars`
4. `terraform.tfvars.json`
5. `*.auto.tfvars` and `*.auto.tfvars.json`, in alphabetical order of file name
6. `-var` and `-var-file` on the command line, in the order you typed them

If a variable has no default and no value anywhere, Terraform asks for it interactively, which you never want in CI.

````challenge
id: tf-variable-precedence
title: Resolve a variable like Terraform
difficulty: medium
prompt: |
  Write `resolve(name, default=None, env=None, tfvars=None, auto_tfvars=None, cli=None)`.

  - `env` is a dict of environment variables (look for `TF_VAR_<name>`).
  - `tfvars` is a dict from terraform.tfvars.
  - `auto_tfvars` is a dict mapping file name → dict of values; apply them in **alphabetical order of file name**.
  - `cli` is a list of `(name, value)` pairs from `-var` flags, in the order typed.

  Return the value Terraform would use. Use the order from this lesson: later sources win. If no source sets it, raise `ValueError("no value for <name>")`.
starter: |
  def resolve(name, default=None, env=None, tfvars=None, auto_tfvars=None, cli=None):
      pass

  print(resolve("env", default="dev", tfvars={"env": "staging"}))
tests: |
  assert resolve("env", default="dev") == "dev"
  assert resolve("env", default="dev", env={"TF_VAR_env": "qa"}) == "qa"
  assert resolve("env", default="dev", env={"TF_VAR_env": "qa"}, tfvars={"env": "staging"}) == "staging"
  assert resolve("env", tfvars={"env": "staging"}, auto_tfvars={"b.auto.tfvars": {"env": "b"}, "a.auto.tfvars": {"env": "a"}}) == "b"
  assert resolve("env", tfvars={"env": "staging"}, cli=[("env", "prod"), ("region", "x"), ("env", "dr")]) == "dr"
  assert resolve("size", default=1, cli=[("env", "prod")]) == 1
  try:
      resolve("missing")
      assert False, "should raise"
  except ValueError as e:
      assert "missing" in str(e)
````

```quiz
- q: Which file does Terraform load automatically?
  options: ["dev.tfvars", "terraform.tfvars", "vars.txt", "values.yaml"]
  answer: 1
  explain: terraform.tfvars and *.auto.tfvars load automatically. Other .tfvars files need -var-file.
- q: Which wins, terraform.tfvars or -var on the command line?
  options: ["terraform.tfvars", "-var on the command line", "Whichever is longer", "Terraform raises an error"]
  answer: 1
- q: What does `sensitive = true` do?
  options: ["Encrypts the value in state", "Hides the value in plan and apply output", "Stops the variable being used", "Stores it in a vault"]
  answer: 1
  explain: The value is still saved in state in plain text, which is why state must be protected.
```

# Locals and Outputs {#locals-outputs}

## locals: names for values you compute

```hcl
locals {
  name_prefix = "skuru-${var.env}"
  common_tags = {
    project     = "skuru"
    environment = var.env
    managed_by  = "terraform"
  }
}

resource "aws_s3_bucket" "uploads" {
  bucket = "${local.name_prefix}-uploads"
  tags   = local.common_tags
}
```

A variable is an **input** someone sets; a local is a **private helper** inside the configuration. If nobody outside should change it, make it a local.

## outputs: values to hand back

```hcl
# outputs.tf
output "uploads_bucket" {
  description = "Name of the bucket learners' uploads go to."
  value       = aws_s3_bucket.uploads.bucket
}

output "db_endpoint" {
  value     = aws_db_instance.main.endpoint
  sensitive = true
}
```

```bash
terraform output                    # all outputs
terraform output -raw uploads_bucket   # just the value, for scripts
terraform output -json              # everything as JSON, for CI
```

Outputs are also how a **module** hands values to the code that called it (see Modules).

```quiz
- q: When should a value be a local instead of a variable?
  options: ["When it must be set from outside", "When it's computed inside and nobody outside should change it", "When it's a secret", "Never"]
  answer: 1
- q: Which command prints one output with no quotes, ready for a shell script?
  options: ["terraform output -json", "terraform output -raw NAME", "terraform show", "terraform state list"]
  answer: 1
```

# Data Sources {#data-sources}

A **data source** reads something that already exists, without managing it. Its address starts with `data.`.

```hcl
# Find the newest Ubuntu 24.04 image instead of hard-coding an AMI ID
data "aws_ami" "ubuntu" {
  most_recent = true
  owners      = ["099720109477"]   # Canonical
  filter {
    name   = "name"
    values = ["ubuntu/images/hvm-ssd-gp3/ubuntu-noble-24.04-amd64-server-*"]
  }
}

data "aws_availability_zones" "available" {
  state = "available"
}

resource "aws_instance" "web" {
  ami               = data.aws_ami.ubuntu.id
  instance_type     = "t3.micro"
  availability_zone = data.aws_availability_zones.available.names[0]
}
```

Use data sources for things another team or another Terraform project owns: a shared network, a DNS zone, the current account ID (`data "aws_caller_identity" "me" {}`).

```quiz
- q: What is the difference between a resource and a data source?
  options: ["None", "A resource is managed (created, changed, destroyed); a data source is only read", "Data sources are faster", "Resources can't have attributes"]
  answer: 1
- q: How do you refer to the ID from `data "aws_ami" "ubuntu"`?
  options: ["aws_ami.ubuntu.id", "data.aws_ami.ubuntu.id", "var.ubuntu", "ami.ubuntu"]
  answer: 1
```

# Expressions and Functions {#expressions}

## Conditionals

```hcl
instance_type = var.env == "prod" ? "m7g.large" : "t4g.micro"
```

## for expressions

```hcl
locals {
  teams = ["data", "web", "ml"]

  upper_teams  = [for t in local.teams : upper(t)]                  # list
  bucket_names = { for t in local.teams : t => "skuru-${t}-scratch" } # map
  big_teams    = [for t in local.teams : t if length(t) > 2]        # with a filter
}
```

## Splat: one attribute from many

```hcl
output "worker_ips" {
  value = aws_instance.worker[*].private_ip   # from a count resource
}

output "team_buckets" {
  value = [for b in aws_s3_bucket.team : b.bucket]   # from a for_each resource
}
```

## dynamic blocks

```hcl
variable "open_ports" {
  default = [80, 443]
}

resource "aws_security_group" "web" {
  name = "web"

  dynamic "ingress" {
    for_each = var.open_ports
    content {
      from_port   = ingress.value
      to_port     = ingress.value
      protocol    = "tcp"
      cidr_blocks = ["0.0.0.0/0"]
    }
  }
}
```

## Built-in functions you'll use often

| Function | Example | Result |
|---|---|---|
| `merge` | `merge(local.common_tags, { role = "db" })` | combined map |
| `lookup` | `lookup(var.sizes, var.env, "small")` | value or default |
| `join` / `split` | `join(",", ["a", "b"])` | `"a,b"` |
| `format` | `format("%s-%03d", "web", 7)` | `"web-007"` |
| `cidrsubnet` | `cidrsubnet("10.0.0.0/16", 8, 1)` | `"10.0.1.0/24"` |
| `file` | `file("${path.module}/init.sh")` | file contents |
| `templatefile` | `templatefile("user_data.tftpl", { env = var.env })` | rendered text |
| `jsonencode` | `jsonencode({ Version = "2012-10-17" })` | JSON text |
| `try` | `try(var.settings.port, 8080)` | value or fallback |

Try them live with `terraform console`:

```text
$ terraform console
> cidrsubnet("10.0.0.0/16", 8, 2)
"10.0.2.0/24"
> [for n in range(3) : "worker-${n}"]
["worker-0", "worker-1", "worker-2"]
```

```exercise
prompt: Complete the conditional so prod gets 3 servers and every other environment gets 1.
lang: hcl
code: |
  count = var.env == "prod" ___ 3 : 1
answers: ["?"]
```

```quiz
- q: What does `[for t in local.teams : upper(t)]` produce?
  options: ["A map", "A list of the team names in capitals", "A single string", "An error"]
  answer: 1
- q: When do you need a dynamic block?
  options: ["To repeat a nested block like ingress from a list", "To create many resources", "To read existing infrastructure", "To make a variable optional"]
  answer: 0
- q: Which command lets you try expressions interactively?
  options: ["terraform shell", "terraform console", "terraform repl", "terraform eval"]
  answer: 1
```

# State {#state}

Terraform records what it created in a **state file** (`terraform.tfstate`). State maps each resource address in your code to a real object (`aws_s3_bucket.uploads` → bucket `skuru-dev-uploads`), and stores attributes so plans are fast.

## Rules for state

- **Never edit it by hand.** Use the `terraform state` commands.
- **Never commit it to Git.** It often contains passwords, keys and connection strings in plain text, even for `sensitive` values.
- **Share it safely** with a remote backend (next lesson), so two people never apply at once.
- **Back it up.** Remote backends keep versions; turn versioning on.

## State commands

```bash
terraform state list                         # every resource in state
terraform state show aws_s3_bucket.uploads   # its recorded attributes
terraform state rm aws_s3_bucket.old         # forget it (the real bucket stays)
terraform plan -refresh-only                 # see drift without changing anything
```

## Renaming without destroying: moved blocks

If you rename `aws_s3_bucket.photos` to `aws_s3_bucket.media`, Terraform would destroy one and create the other. Tell it the resource only moved:

```hcl
moved {
  from = aws_s3_bucket.photos
  to   = aws_s3_bucket.media
}
```

`moved` also works when you move resources into a module (`to = module.storage.aws_s3_bucket.media`).

## Bringing existing infrastructure under Terraform: import blocks

Someone created a bucket by hand. Write the resource, then an `import` block, and plan:

```hcl
import {
  to = aws_s3_bucket.legacy
  id = "skuru-old-reports"
}

resource "aws_s3_bucket" "legacy" {
  bucket = "skuru-old-reports"
}
```

```bash
terraform plan -generate-config-out=generated.tf   # Terraform can even write the resource block for you
```

## Removing from management: removed blocks

```hcl
removed {
  from = aws_s3_bucket.legacy
  lifecycle {
    destroy = false     # stop managing it, but leave the real bucket alone
  }
}
```

```quiz
- q: Why must terraform.tfstate never go in Git?
  options: ["It's too big", "It can contain secrets in plain text, and Git can't lock it", "Git can't read JSON", "It changes the plan"]
  answer: 1
- q: You renamed a resource in code. How do you stop Terraform destroying and re-creating it?
  options: ["Edit the state file", "Add a moved block", "Run destroy first", "Use depends_on"]
  answer: 1
- q: How do you bring a hand-made bucket under Terraform?
  options: ["Delete it and re-create it", "Write the resource and an import block, then plan and apply", "Copy its JSON into state", "You can't"]
  answer: 1
```

# Remote State and Backends {#backends}

On a team, state lives in a shared **backend** that supports **locking**, so only one `apply` runs at a time.

```sketch
title: "Remote state with locking"
caption: "Both engineers and CI read the same state from the backend. A lock file stops two applies at once."
cellW: 180
nodes:
  - id: a
    label: "Engineer A"
    col: 0
    row: 0
    shape: person
  - id: b
    label: "Engineer B"
    col: 0
    row: 1.4
    shape: person
  - id: ci
    label: "CI pipeline"
    col: 1.4
    row: 2
    shape: pill
    tone: sky
  - id: s3
    label: "S3 bucket"
    col: 2.8
    row: 0.7
    shape: db
    tone: teal
    sub: "versioned, encrypted"
  - id: lock
    label: "Lock file"
    col: 4.1
    row: 0.7
    shape: note
    tone: gold
    sub: ".tflock"
edges:
  - from: a
    to: s3
    label: "apply (holds lock)"
  - from: b
    to: s3
    label: "waits"
  - from: ci
    to: s3
  - from: s3
    to: lock
```

## The S3 backend

```hcl
terraform {
  backend "s3" {
    bucket       = "skuru-terraform-state"
    key          = "prod/platform/terraform.tfstate"   # one key per project and environment
    region       = "af-south-1"
    encrypt      = true
    use_lockfile = true                                # native S3 locking
  }
}
```

`use_lockfile = true` makes Terraform lock state with a small file next to it in the bucket. Older setups used a DynamoDB table (`dynamodb_table`) for locking. That option is now deprecated, so new projects should use `use_lockfile`.

The state bucket itself is created once, by hand or by a tiny separate "bootstrap" configuration, with **versioning on** and **public access blocked**.

## Other backends

| Backend | When |
|---|---|
| `s3` | AWS teams; also S3-compatible stores such as Cloudflare R2 (with custom endpoint settings) |
| `gcs` | Google Cloud |
| `azurerm` | Azure Storage |
| HCP Terraform (`cloud` block) | Hosted runs, a web UI, policies and approvals |
| `local` | Learning on your own laptop only |

## Partial configuration

Backend blocks can't use variables. Keep the shared parts in code and pass the rest at init time:

```bash
terraform init -backend-config="envs/prod.backend.hcl"
```

```hcl
# envs/prod.backend.hcl
bucket = "skuru-terraform-state"
key    = "prod/platform/terraform.tfstate"
region = "af-south-1"
```

## Changing backends

Edit the backend block and run `terraform init -migrate-state`. Terraform copies the state across and asks before overwriting anything.

## Reading another project's outputs

```hcl
data "terraform_remote_state" "network" {
  backend = "s3"
  config = {
    bucket = "skuru-terraform-state"
    key    = "prod/network/terraform.tfstate"
    region = "af-south-1"
  }
}

# data.terraform_remote_state.network.outputs.private_subnet_ids
```

```quiz
- q: What does state locking prevent?
  options: ["Reading state", "Two applies changing the same state at the same time", "Plans", "Provider downloads"]
  answer: 1
- q: Which S3 backend argument turns on native locking?
  options: ["lock = true", "use_lockfile = true", "dynamodb_table", "encrypt = true"]
  answer: 1
- q: Why can't you write `bucket = var.state_bucket` in a backend block?
  options: ["Backends are configured before variables are evaluated", "Buckets can't be variables", "It's a typo", "Variables are only for outputs"]
  answer: 0
  explain: Use partial configuration with -backend-config instead.
```

# Project Structure and Folders {#structure}

Terraform reads **every `.tf` file in the folder you run it in** and treats them as one configuration. File names don't change behaviour, but a standard layout makes every project easy to find your way around.

## One small project

```text
skuru-docs-site/
├── versions.tf        # terraform { required_version, required_providers }
├── providers.tf       # provider "aws" { ... }
├── backend.tf         # terraform { backend "s3" { ... } }
├── variables.tf       # every input variable, with descriptions and types
├── main.tf            # the resources
├── outputs.tf         # every output
├── terraform.tfvars   # values for this project (no secrets)
├── .terraform.lock.hcl
└── .gitignore
```

```text
# .gitignore
.terraform/
*.tfstate
*.tfstate.*
crash.log
*.tfplan
override.tf
override.tf.json
*_override.tf
.terraformrc
terraform.rc
```

As `main.tf` grows, split it by theme: `network.tf`, `database.tf`, `dns.tf`, `iam.tf`.

## A real platform: modules plus environments

```text
infrastructure/
├── modules/                    # reusable building blocks (no backend, no provider config)
│   ├── network/
│   │   ├── main.tf
│   │   ├── variables.tf
│   │   ├── outputs.tf
│   │   └── README.md
│   ├── web-app/
│   └── database/
├── envs/                       # one root module per environment, each with its own state
│   ├── dev/
│   │   ├── backend.tf          # key = "dev/platform/terraform.tfstate"
│   │   ├── main.tf             # calls ../../modules/*
│   │   ├── variables.tf
│   │   └── terraform.tfvars    # small sizes, 1 server
│   ├── staging/
│   └── prod/
│       ├── backend.tf          # key = "prod/platform/terraform.tfstate"
│       ├── main.tf
│       └── terraform.tfvars    # bigger sizes, 3 servers, deletion protection
├── bootstrap/                  # creates the state bucket once
└── .github/workflows/terraform.yml
```

```sketch
title: "Environments reuse the same modules"
caption: "Each environment folder is its own root module with its own state and values, and all of them call the same tested modules."
cellW: 190
nodes:
  - id: dev
    label: "envs/dev"
    col: 0
    row: 0
    shape: round
    tone: sky
    sub: "dev state"
  - id: stg
    label: "envs/staging"
    col: 0
    row: 1.2
    shape: round
    tone: gold
    sub: "staging state"
  - id: prod
    label: "envs/prod"
    col: 0
    row: 2.4
    shape: round
    tone: rose
    sub: "prod state"
  - id: mods
    label: "modules/"
    col: 2.4
    row: 1.2
    shape: box
    tone: teal
    sub: "network · web-app · db"
edges:
  - from: dev
    to: mods
  - from: stg
    to: mods
  - from: prod
    to: mods
groups:
  - label: "One root module per environment"
    nodes: [dev, stg, prod]
    tone: plain
```

## Split big systems by blast radius

Don't put a whole company in one state file. Split by **how often it changes** and **how bad a mistake would be**:

- `network` (changes rarely, breaks everything if wrong)
- `data` (databases, buckets: protect from deletion)
- `apps` (changes daily)
- `dns` and `iam`

Smaller states plan faster, and a bad apply can only damage one slice.

```quiz
- q: Which files does Terraform read in a folder?
  options: ["Only main.tf", "Every .tf file in that folder", "Every .tf file in every subfolder", "Only files listed in terraform.tfvars"]
  answer: 1
  explain: Subfolders are only read when you call them as modules.
- q: What belongs in a reusable module folder?
  options: ["A backend block and production credentials", "Resources, variables and outputs, without a backend", "terraform.tfstate", "Environment-specific .tfvars"]
  answer: 1
- q: Why split infrastructure into several state files?
  options: ["Terraform requires it", "To limit the blast radius of mistakes and speed up plans", "To use more providers", "To avoid modules"]
  answer: 1
```

# Modules {#modules}

A **module** is a folder of Terraform files that you call from another configuration, like a function: **variables** are its parameters and **outputs** are its return values. Every configuration is a module; the one you run commands in is the **root module**, and the ones it calls are **child modules**.

## Write a module

```hcl
# modules/static-site/variables.tf
variable "name" {
  description = "Bucket name for the site."
  type        = string
}

variable "tags" {
  description = "Tags added to every resource."
  type        = map(string)
  default     = {}
}
```

```hcl
# modules/static-site/main.tf
resource "aws_s3_bucket" "this" {
  bucket = var.name
  tags   = var.tags
}

resource "aws_s3_bucket_versioning" "this" {
  bucket = aws_s3_bucket.this.id
  versioning_configuration {
    status = "Enabled"
  }
}

resource "aws_s3_bucket_public_access_block" "this" {
  bucket                  = aws_s3_bucket.this.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}
```

```hcl
# modules/static-site/outputs.tf
output "bucket_name" {
  value = aws_s3_bucket.this.bucket
}

output "bucket_arn" {
  value = aws_s3_bucket.this.arn
}
```

## Call it

```hcl
# envs/dev/main.tf
module "docs_site" {
  source = "../../modules/static-site"

  name = "skuru-dev-docs"
  tags = { environment = "dev" }
}

output "docs_bucket" {
  value = module.docs_site.bucket_name     # read a module's output
}
```

After adding or changing a module's `source`, run `terraform init` again.

## Where modules come from

```hcl
module "vpc" {
  source  = "terraform-aws-modules/vpc/aws"   # public registry
  version = "~> 6.0"                          # always pin registry modules
  # ...
}

module "site" {
  source = "git::https://github.com/skuru/terraform-modules.git//static-site?ref=v1.4.0"  # a Git tag
}
```

| Source | Example | Pin with |
|---|---|---|
| Local path | `../../modules/static-site` | Git history of your repo |
| Terraform Registry | `terraform-aws-modules/vpc/aws` | `version = "~> 6.0"` |
| Git | `git::https://...//folder?ref=v1.4.0` | `?ref=` a tag |
| Private registry | `app.terraform.io/skuru/site/aws` | `version` |

## Many module instances

`count` and `for_each` work on modules too:

```hcl
module "team_site" {
  for_each = toset(["data", "web", "ml"])
  source   = "../../modules/static-site"
  name     = "skuru-${each.key}-docs"
}
```

## What makes a good module

- **One clear job** (a network, a static site, a database), not "everything".
- **Sensible defaults**, few required inputs, and a `description` on every variable and output.
- **No provider or backend blocks** inside; the caller configures those.
- **Outputs for anything a caller might need** (IDs, ARNs, endpoints).
- A **README** with an example, and **version tags** so callers can upgrade on purpose.
- Don't wrap a single resource in a module just to rename its arguments.

```exercise
prompt: Complete the reference that reads the bucket_name output from the module called docs_site.
lang: hcl
code: |
  value = ___.docs_site.bucket_name
answers: [module]
```

```quiz
- q: In the function comparison, what are a module's outputs?
  options: ["Its parameters", "Its return values", "Its provider", "Its state"]
  answer: 1
- q: What must you run after adding a new module block?
  options: ["terraform fmt", "terraform init", "terraform destroy", "Nothing"]
  answer: 1
- q: Why pin a registry module with version?
  options: ["It's faster", "So an upstream release can't change your infrastructure without you choosing it", "The registry requires it", "To skip init"]
  answer: 1
```

# Environments {#environments}

You need **separate environments** so a mistake in testing can't take down what learners use. Each environment needs its **own state** and its **own values**, built from the **same code**.

## Option 1: a folder per environment (recommended)

The layout from the Structure lesson: `envs/dev`, `envs/staging`, `envs/prod`, each a small root module that calls shared modules.

```hcl
# envs/prod/main.tf
module "web" {
  source         = "../../modules/web-app"
  env            = "prod"
  instance_type  = "m7g.large"
  instance_count = 3
  deletion_protection = true
}
```

- Every environment is explicit and can differ on purpose (prod has a read replica, dev doesn't).
- Each has its own backend key, and can have its **own cloud account** and credentials.
- Promotion is a pull request: change `envs/dev`, apply, then make the same change in staging and prod.

## Option 2: one folder, a .tfvars file per environment

```text
app/
├── main.tf
├── variables.tf
└── envs/
    ├── dev.tfvars
    ├── staging.tfvars
    └── prod.tfvars
```

```bash
terraform init -backend-config=envs/prod.backend.hcl -reconfigure
terraform plan -var-file=envs/prod.tfvars
```

Less code, but it's easy to run the prod values against the dev backend. Wrap the commands in a script or CI job so the pairs always match.

## Option 3: workspaces

```bash
terraform workspace new staging
terraform workspace select staging
terraform workspace list
```

Each workspace keeps a separate state for the same folder, and `terraform.workspace` tells your code which one is active:

```hcl
locals {
  sizes = { dev = "t4g.micro", staging = "t4g.small", prod = "m7g.large" }
  size  = local.sizes[terraform.workspace]
}
```

Workspaces are handy for short-lived copies (a preview environment per pull request). For long-lived dev and prod they share the same backend and credentials, and nothing on screen shows which one you're in, which makes them risky. Most teams use folders for real environments.

| | Folders | .tfvars per env | Workspaces |
|---|---|---|---|
| Separate state | ✓ | ✓ (via backend config) | ✓ |
| Separate credentials and accounts | ✓ easy | possible | hard |
| Environments can differ in structure | ✓ | limited | limited |
| Risk of applying to the wrong one | low | medium | higher |
| Best for | dev, staging, prod | small projects | temporary previews |

## What usually differs between environments

| Setting | dev | prod |
|---|---|---|
| Server size and count | small, 1 | larger, 3+ across zones |
| Database | single, small, can be deleted | multi-zone, backups, `deletion_protection` |
| Domains | `dev.skurulearning.com` | `skurulearning.com` |
| Alerts | none or to a chat channel | paging |
| Who can apply | any engineer | CI only, after approval |

```quiz
- q: What must every environment have of its own?
  options: ["Its own copy of the module code", "Its own state", "Its own Terraform version", "Its own provider plug-in"]
  answer: 1
- q: Why do most teams prefer folders over workspaces for prod?
  options: ["Workspaces don't support AWS", "Folders make the environment explicit and can use separate credentials", "Folders are faster", "Workspaces can't store state"]
  answer: 1
- q: Which value tells your code the current workspace?
  options: ["var.workspace", "terraform.workspace", "local.env", "path.workspace"]
  answer: 1
```

# Configuration and Secrets {#configuration}

**Configuration** is everything that changes between projects or environments without changing the code: names, sizes, regions, feature switches and credentials. Keep it in clearly separated places:

| What | Where |
|---|---|
| Structure (which resources exist) | `.tf` files, reviewed in pull requests |
| Non-secret values (sizes, names, counts) | `.tfvars` per environment, committed |
| Provider credentials | environment variables, CI secrets, or OIDC (no long-lived keys) |
| App secrets (DB passwords, API keys) | a secret manager (AWS Secrets Manager, Vault, Cloudflare secrets); Terraform references them |
| Backend settings | `backend.tf` plus a `-backend-config` file per environment |

## Let the platform make the password

Better than passing a password in: have the cloud generate and store it, so it never appears in your shell history.

```hcl
resource "aws_db_instance" "main" {
  identifier                  = "skuru-${var.env}"
  engine                      = "postgres"
  instance_class              = var.db.size
  allocated_storage           = var.db.storage_gb
  username                    = "skuru_admin"
  manage_master_user_password = true    # AWS generates it and keeps it in Secrets Manager
  deletion_protection         = var.env == "prod"
  skip_final_snapshot         = var.env != "prod"
}
```

## Reading an existing secret

```hcl
data "aws_secretsmanager_secret_version" "stripe" {
  secret_id = "skuru/${var.env}/stripe"
}

# jsondecode(data.aws_secretsmanager_secret_version.stripe.secret_string)["api_key"]
```

The value still lands in state, which is one more reason state must be encrypted and access-controlled. Newer Terraform versions add **ephemeral resources** and **write-only arguments**, which let some secrets pass through without being saved in state; use them where your provider supports them.

## Feature switches

```hcl
variable "enable_cdn" {
  type    = bool
  default = false
}

resource "aws_cloudfront_distribution" "site" {
  count = var.enable_cdn ? 1 : 0
  # ...
}
```

```quiz
- q: Where should the production database password come from?
  options: ["terraform.tfvars in Git", "A secret manager, or let the platform generate and store it", "The README", "A comment in main.tf"]
  answer: 1
- q: What does `count = var.enable_cdn ? 1 : 0` do?
  options: ["Creates two CDNs", "Creates the resource only when the switch is on", "Deletes the CDN", "Always creates one"]
  answer: 1
- q: Does `sensitive = true` keep a value out of state?
  options: ["Yes", "No; it only hides it in output, so state must still be protected", "Only in prod", "Only for outputs"]
  answer: 1
```

# Terraform in CI/CD {#ci-cd}

On a team, nobody runs `terraform apply` from a laptop against production. A pipeline does:

1. **On every pull request:** `fmt -check`, `validate`, lint and security scan, then `plan`, with the plan posted for review.
2. **After merge to main:** `apply` the **reviewed** plan, with a required approval for production.

```sketch
title: "Plan on pull request, apply after approval"
caption: "The plan is reviewed with the code. Only the reviewed plan is applied, and production waits for a person to approve it."
cellW: 165
nodes:
  - id: pr
    label: "Pull request"
    col: 0
    row: 0
    shape: doc
    tone: sky
  - id: chk
    label: "fmt · validate"
    col: 1.2
    row: 0
    shape: pill
  - id: plan
    label: "plan"
    col: 2.4
    row: 0
    shape: diamond
    tone: gold
  - id: rev
    label: "Review"
    col: 3.6
    row: 0
    shape: person
  - id: merge
    label: "Merge"
    col: 3.6
    row: 1.4
    shape: pill
  - id: appr
    label: "Approval"
    col: 2.4
    row: 1.4
    shape: diamond
    tone: rose
    sub: "prod only"
  - id: apply
    label: "apply"
    col: 1.2
    row: 1.4
    shape: pill
    tone: teal
edges:
  - from: pr
    to: chk
  - from: chk
    to: plan
  - from: plan
    to: rev
  - from: rev
    to: merge
  - from: merge
    to: appr
  - from: appr
    to: apply
```

## A GitHub Actions workflow

```yaml
# .github/workflows/terraform.yml
name: terraform
on:
  pull_request:
    paths: ["infrastructure/**"]
  push:
    branches: [main]
    paths: ["infrastructure/**"]

permissions:
  contents: read
  id-token: write          # lets the job sign in to AWS with OIDC, no stored keys
  pull-requests: write     # to comment the plan

jobs:
  plan:
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: infrastructure/envs/prod
    steps:
      - uses: actions/checkout@v4
      - uses: hashicorp/setup-terraform@v3
      - uses: aws-actions/configure-aws-credentials@v4
        with:
          role-to-assume: arn:aws:iam::123456789012:role/terraform-plan
          aws-region: af-south-1
      - run: terraform fmt -check -recursive
      - run: terraform init -input=false
      - run: terraform validate
      - run: terraform plan -input=false -out=tfplan
      - uses: actions/upload-artifact@v4
        with:
          name: tfplan
          path: infrastructure/envs/prod/tfplan

  apply:
    if: github.ref == 'refs/heads/main' && github.event_name == 'push'
    needs: plan
    runs-on: ubuntu-latest
    environment: production          # GitHub waits for a required reviewer here
    defaults:
      run:
        working-directory: infrastructure/envs/prod
    steps:
      - uses: actions/checkout@v4
      - uses: hashicorp/setup-terraform@v3
      - uses: aws-actions/configure-aws-credentials@v4
        with:
          role-to-assume: arn:aws:iam::123456789012:role/terraform-apply
          aws-region: af-south-1
      - uses: actions/download-artifact@v4
        with:
          name: tfplan
          path: infrastructure/envs/prod
      - run: terraform init -input=false
      - run: terraform apply -input=false tfplan
```

Key ideas:

- **`-out=tfplan` then `apply tfplan`** applies exactly what was reviewed, nothing newer.
- **OIDC** (`id-token: write` plus an IAM role) means no long-lived cloud keys sit in GitHub secrets.
- Use a **read-only role for plan** and a **write role for apply**.
- **`-input=false`** makes the job fail instead of waiting for a typed answer.

```quiz
- q: Why save the plan with -out and apply that file?
  options: ["It's faster", "So exactly the reviewed changes are applied, even if something changed since", "Terraform requires it", "To skip init"]
  answer: 1
- q: What does OIDC give a CI pipeline?
  options: ["Faster plans", "Short-lived cloud credentials without storing keys", "A web UI", "Free cloud credits"]
  answer: 1
- q: Who should be able to apply to production?
  options: ["Anyone with a laptop", "The pipeline, after a required approval", "Only the newest engineer", "Nobody, ever"]
  answer: 1
```

# Testing and Quality {#testing}

## The quality ladder

| Check | Command | Catches |
|---|---|---|
| Format | `terraform fmt -check -recursive` | style differences |
| Validate | `terraform validate` | syntax errors, wrong types, missing arguments |
| Lint | `tflint` | provider-specific mistakes (an instance type that doesn't exist) |
| Security scan | `trivy config .` or `checkov -d .` | public buckets, open ports, missing encryption |
| Plan review | `terraform plan` | what will actually change |
| Tests | `terraform test` | your module behaves as promised |

## Guard rails in the code

```hcl
variable "cidr" {
  type = string
  validation {
    condition     = can(cidrhost(var.cidr, 0))
    error_message = "cidr must be a valid network, like 10.0.0.0/16."
  }
}

resource "aws_instance" "web" {
  # ...
  lifecycle {
    precondition {
      condition     = data.aws_ami.ubuntu.architecture == "x86_64"
      error_message = "This module expects an x86_64 image."
    }
    postcondition {
      condition     = self.public_ip != ""
      error_message = "The web server did not get a public IP."
    }
  }
}

# check blocks warn after apply without failing it
check "site_is_up" {
  data "http" "home" {
    url = "https://${module.docs_site.domain}"
  }
  assert {
    condition     = data.http.home.status_code == 200
    error_message = "The site did not answer 200."
  }
}
```

## terraform test

Tests live in `*.tftest.hcl` files next to a module. A `run` block can `plan` (fast, nothing created) or `apply` (creates real, temporary infrastructure and destroys it afterwards).

```hcl
# modules/static-site/tests/naming.tftest.hcl
variables {
  name = "skuru-test-docs"
}

run "bucket_uses_the_given_name" {
  command = plan

  assert {
    condition     = aws_s3_bucket.this.bucket == "skuru-test-docs"
    error_message = "The bucket name should match var.name."
  }
}

run "public_access_is_blocked" {
  command = plan

  assert {
    condition     = aws_s3_bucket_public_access_block.this.block_public_acls == true
    error_message = "Public ACLs must be blocked."
  }
}
```

```bash
cd modules/static-site
terraform init
terraform test
```

```quiz
- q: Which tool finds public buckets and open ports before you apply?
  options: ["terraform fmt", "A security scanner such as trivy or checkov", "terraform output", "terraform console"]
  answer: 1
- q: What does a run block with `command = plan` in a .tftest.hcl file create?
  options: ["Real infrastructure", "Nothing; it checks the plan", "A state file in Git", "A new workspace"]
  answer: 1
- q: Where does a variable validation run?
  options: ["After apply", "When the value is set, before planning continues", "Only in CI", "Never"]
  answer: 1
```

# Project: A Static Site in Two Environments {#project}

Put it all together. You'll build a module, call it from dev and prod, keep state remote, and ship it through CI. You need an AWS account; everything here fits in the free tier if you destroy it afterwards.

## 1. Lay out the folders

```text
docs-infra/
├── bootstrap/                 # run once: the state bucket
│   └── main.tf
├── modules/
│   └── static-site/
│       ├── main.tf
│       ├── variables.tf
│       ├── outputs.tf
│       └── tests/naming.tftest.hcl
└── envs/
    ├── dev/
    │   ├── backend.tf
    │   ├── main.tf
    │   └── versions.tf
    └── prod/
        ├── backend.tf
        ├── main.tf
        └── versions.tf
```

## 2. Bootstrap the state bucket (local state, run once)

```hcl
# bootstrap/main.tf
terraform {
  required_providers {
    aws = { source = "hashicorp/aws", version = "~> 6.0" }
  }
}

provider "aws" {
  region = "af-south-1"
}

resource "aws_s3_bucket" "state" {
  bucket = "docs-infra-state-<your-initials>"
  lifecycle {
    prevent_destroy = true
  }
}

resource "aws_s3_bucket_versioning" "state" {
  bucket = aws_s3_bucket.state.id
  versioning_configuration {
    status = "Enabled"
  }
}

resource "aws_s3_bucket_public_access_block" "state" {
  bucket                  = aws_s3_bucket.state.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}
```

## 3. Write the module

Use the `static-site` module from the Modules lesson, plus its test file from the Testing lesson. Run `terraform test` inside it.

## 4. Call it from each environment

```hcl
# envs/dev/backend.tf
terraform {
  backend "s3" {
    bucket       = "docs-infra-state-<your-initials>"
    key          = "dev/docs/terraform.tfstate"
    region       = "af-south-1"
    encrypt      = true
    use_lockfile = true
  }
}
```

```hcl
# envs/dev/main.tf
provider "aws" {
  region = "af-south-1"
  default_tags {
    tags = { project = "docs", environment = "dev", managed_by = "terraform" }
  }
}

module "site" {
  source = "../../modules/static-site"
  name   = "docs-dev-<your-initials>"
}

output "bucket" {
  value = module.site.bucket_name
}
```

Copy `envs/dev` to `envs/prod`, then change the backend `key` to `prod/docs/terraform.tfstate`, the bucket name, and the environment tag.

## 5. Plan, apply, change, destroy

```bash
cd envs/dev
terraform init
terraform plan -out=tfplan
terraform apply tfplan
terraform output bucket

# change a tag in main.tf and plan again: you should see one "~ update in place"

terraform destroy
```

## 6. Ship it through CI

Add the workflow from the CI/CD lesson, pointed at `envs/prod`, with a `production` environment that needs your approval. Open a pull request and read the plan before you merge.

## Your checklist

- [ ] `terraform fmt -check -recursive` passes
- [ ] `terraform validate` passes in both environments
- [ ] The module's `terraform test` passes
- [ ] dev and prod have different state keys
- [ ] No secrets or `.tfstate` files in Git
- [ ] You destroyed what you created (check the AWS console)

# Best Practices and Next Steps {#next-steps}

## Habits of good Terraform engineers

1. **Read every plan.** Look hard at every `-` and `-/+`.
2. **Small, frequent changes** in pull requests, applied by CI.
3. **Remote, locked, versioned, encrypted state**, split by blast radius.
4. **Pin versions** of Terraform, providers and modules, and commit the lock file.
5. **No secrets in code or Git.** OIDC for CI, a secret manager for apps.
6. **Modules with one job**, documented, tested and tagged.
7. **Folders for long-lived environments**, workspaces only for temporary copies.
8. **Tag everything** (`default_tags`) with project, environment and owner so costs are traceable.
9. **`prevent_destroy` and `deletion_protection`** on data you can't lose.
10. **Never click-change** something Terraform manages; it will undo it or drift.

## Common errors and what they mean

| Error | Usual cause | Fix |
|---|---|---|
| `Error acquiring the state lock` | Someone (or a crashed run) holds the lock | Wait; if a run truly died, `terraform force-unlock LOCK_ID` |
| `Provider configuration not present` | A resource in state uses a provider you removed | Put the provider back, or remove the resource from state |
| `Inconsistent dependency lock file` | Providers changed | `terraform init -upgrade` and commit the lock file |
| `Cycle: ...` | Two resources refer to each other | Break the loop with a separate resource or remove a reference |
| `Reference to undeclared resource` | Typo or the resource is in another module | Check the address; use a module output |

## Where to go next

| Next | Why |
|---|---|
| [Deployment & DevOps](/learn/deployment) | Docker, CI/CD and shipping apps onto the infrastructure you build |
| [Networking](/learn/networking) | VPCs, subnets, DNS and HTTPS, so your network modules make sense |
| [Cybersecurity Essentials](/learn/security) | Least privilege, secrets and securing what you deploy |
| [MLOps](/learn/mlops) | Infrastructure for training and serving models |

```quiz
- q: What should you check most carefully in a plan?
  options: ["The colours", "Every destroy (-) and replace (-/+)", "The number of lines", "The provider version"]
  answer: 1
- q: '"Error acquiring the state lock" usually means…'
  options: ["Your code has a typo", "Another run holds the lock, or a run crashed while holding it", "The provider is missing", "AWS is down"]
  answer: 1
- q: Someone changed a Terraform-managed security group by hand. What happens at the next plan?
  options: ["Nothing", "Terraform shows the drift and plans to change it back to the code", "Terraform updates the code", "The state file is deleted"]
  answer: 1
```

```exam
- q: "What does `terraform plan` do?"
  options: ["Creates infrastructure", "Shows what would change without changing anything", "Downloads Terraform", "Deletes state"]
  answer: 1
- q: "Which command downloads the providers a configuration needs?"
  options: ["terraform init", "terraform get", "terraform apply", "terraform providers fetch"]
  answer: 0
- q: "In a plan, what does `-/+` mean?"
  options: ["Update in place", "Destroy and re-create (replace)", "Read a data source", "No change"]
  answer: 1
  explain: "Replacements can cause downtime or data loss."
- q: "Which file should be committed to Git?"
  options: ["terraform.tfstate", ".terraform/", ".terraform.lock.hcl", "crash.log"]
  answer: 2
- q: "Why must terraform.tfstate never be committed?"
  options: ["It's too large", "It can contain secrets in plain text and can't be locked by Git", "Git can't store JSON", "It's regenerated each run"]
  answer: 1
- q: "What does `version = \"~> 6.0\"` allow?"
  options: ["Only 6.0.0", "6.0 up to, but not including, 7.0", "Any version", "Versions below 6.0"]
  answer: 1
- q: "Why is for_each usually safer than count for named resources?"
  options: ["It's faster", "Items have stable keys, so removing one doesn't shift the others", "count is deprecated", "for_each needs no state"]
  answer: 1
- q: "Which is loaded automatically?"
  options: ["prod.tfvars", "terraform.tfvars", "values.yaml", "vars.env"]
  answer: 1
- q: "Which wins: terraform.tfvars or -var on the command line?"
  options: ["terraform.tfvars", "-var on the command line", "Neither; Terraform errors", "Whichever is alphabetically first"]
  answer: 1
- q: "What is the difference between a resource and a data source?"
  options: ["None", "A resource is managed; a data source is only read", "Data sources cost money", "Resources can't be referenced"]
  answer: 1
- q: "You renamed a resource in code. How do you avoid it being destroyed and re-created?"
  options: ["Edit the state file", "Add a moved block", "Use depends_on", "Run destroy first"]
  answer: 1
- q: "Which S3 backend setting turns on native state locking?"
  options: ["use_lockfile = true", "lock = true", "encrypt = true", "dynamodb = false"]
  answer: 0
  explain: "dynamodb_table is deprecated."
- q: "What is a module's output most like?"
  options: ["A function's return value", "A parameter", "A provider", "A backend"]
  answer: 0
- q: "What must every environment (dev, staging, prod) have of its own?"
  options: ["Its own copy of the modules", "Its own state", "Its own Terraform binary", "Its own provider plug-in"]
  answer: 1
- q: "Why do most teams use a folder per environment rather than workspaces for prod?"
  options: ["Workspaces can't store state", "Folders make the environment explicit and allow separate credentials", "Folders are faster", "Workspaces only work on AWS"]
  answer: 1
- q: "Where should a production database password come from?"
  options: ["terraform.tfvars in Git", "A secret manager, or generated and stored by the platform", "A comment", "The module README"]
  answer: 1
- q: "Why save the plan with -out and apply that file in CI?"
  options: ["It's faster", "So exactly the reviewed changes are applied", "It skips init", "It's required by GitHub"]
  answer: 1
- q: "What does OIDC give a CI pipeline?"
  options: ["Short-lived cloud credentials without stored keys", "Free compute", "A web UI", "Faster plans"]
  answer: 0
- q: "A run block with `command = plan` in a .tftest.hcl file\u2026"
  options: ["Creates real infrastructure", "Checks assertions against the plan without creating anything", "Deletes state", "Formats files"]
  answer: 1
- q: "\"Error acquiring the state lock\" usually means\u2026"
  options: ["A typo in main.tf", "Another run holds the lock, or a crashed run left it", "The provider is missing", "Your credentials expired"]
  answer: 1
```
