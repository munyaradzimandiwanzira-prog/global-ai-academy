---
id: cuda
title: CUDA & GPU Programming
short: CUDA
category: ai
level: advanced
language: python
color: "#4E7A0F"
icon: "🟩"
order: 50.7
premium: true
preview: 3
summary: Write code that runs on thousands of GPU threads at once. Learn kernels, threads and blocks, the memory hierarchy, shared-memory tiling, reductions, streams, profiling, CUDA from Python, and how AI libraries use tensor cores and fused kernels. Simulations run in your browser; every program runs on a free cloud GPU.
tags: [cuda, gpu, nvidia, parallel programming, kernels, shared memory, numba, cupy, triton, tensor cores, flashattention, hpc]
---

# Why GPUs? {#why-gpus}

A CPU is a handful of very clever workers. A GPU is **thousands of simple workers** that all do the same kind of job at the same time. Modern AI exists because training a neural network is mostly the same small sum done billions of times, which is exactly the job GPUs are built for.

**CUDA** is NVIDIA's platform for programming its GPUs. You write a **kernel**, a function that runs once per thread, and launch it on as many threads as you need: thousands or millions. PyTorch, TensorFlow, JAX, vLLM and almost every AI library you will use sit on top of CUDA.

> **Memory trick: the head chef and the canteen.** A CPU core is a head chef: it can cook anything, fast, one complex dish at a time. A GPU is a school canteen with 2,000 cooks who each make the same sandwich. For one wedding cake, hire the chef. For 2,000 lunches by noon, the canteen wins easily.

## Latency vs throughput

| | CPU | GPU (NVIDIA T4, the free Colab GPU) |
|---|---|---|
| Cores | 4–64 powerful cores | 2,560 simple CUDA cores in 40 "streaming multiprocessors" (SMs) |
| Designed for | **Latency**: finish one task as fast as possible | **Throughput**: finish as many tasks per second as possible |
| Good at | Branching logic, operating systems, web servers | Same operation on huge arrays: images, matrices, simulations |
| Memory | Large, low latency caches | 16 GB of memory at about 320 GB/s, with very high latency hidden by having many threads |
| Peak FP32 maths | A few hundred GFLOP/s to a few TFLOP/s | About 8 TFLOP/s (about 65 TFLOP/s on FP16 tensor cores) |

The key idea: a GPU **hides slow memory by keeping thousands of threads in flight**. While one group of threads waits for data, another group computes. That is why GPUs need *lots* of parallel work to be fast. Ten threads on a GPU is a waste; ten million is a good day.

## Will my program get faster? Amdahl's law

Only the parallel part of a program speeds up. If 10% must run serially, even infinite GPU cores give at most a 10× speed-up. This is **Amdahl's law**:

```latex
\text{speed-up} = \frac{1}{(1 - p) + \dfrac{p}{s}}
```

where `p` is the fraction of time that can run in parallel and `s` is how much faster that part runs.

```python run title="Amdahl's law: how much does the serial part cost you?"
def speedup(parallel_fraction, parallel_speedup):
    serial = 1 - parallel_fraction
    return 1 / (serial + parallel_fraction / parallel_speedup)

print("parallel part |  10x GPU |  100x GPU | 1000x GPU")
for p in [0.50, 0.90, 0.95, 0.99, 0.999]:
    row = [speedup(p, s) for s in (10, 100, 1000)]
    print(f"     {p:6.1%}   | {row[0]:6.1f}x  | {row[1]:7.1f}x  | {row[2]:7.1f}x")
```

> **Concept trick: move the whole pipeline.** At 90% parallel, a 1000× faster GPU gives under 10×. That is why real GPU programs keep data *on the GPU* across many steps, instead of copying back to the CPU between each one.

## What runs well on a GPU?

| Great fit | Poor fit |
|---|---|
| Matrix multiply, convolutions, attention | A linked list walked one node at a time |
| Applying the same formula to every pixel, particle or array element | Code full of different branches per item |
| Reductions over huge arrays (sum, max, histogram) | Tiny arrays (the copy to the GPU costs more than the work) |
| Monte Carlo simulation, physics, finance pricing | File I/O, network calls, user interfaces |

## The CUDA ecosystem

You rarely write raw CUDA for everyday AI work, but understanding it tells you **why** your model is slow and **what** to fix.

| Layer | Examples | When you touch it |
|---|---|---|
| Frameworks | PyTorch, JAX, TensorFlow | Every day: `model.to("cuda")` |
| Libraries | cuBLAS (matrix maths), cuDNN (neural nets), NCCL (multi-GPU), Thrust, CUB | Called for you by frameworks |
| Kernel languages | **CUDA C++**, Triton (Python), Numba, CuPy raw kernels | Custom operations and fused kernels |
| Driver and hardware | The NVIDIA driver, `nvidia-smi`, the GPU itself | Setting up machines, debugging |

## How to follow this course

- **In your browser:** the Python blocks marked *Run* simulate how GPU threads, memory and timing behave. They run here, instantly, on any device.
- **On a real GPU:** every CUDA program in this course is also in the course notebook. Open it in Google Colab, choose **Runtime › Change runtime type › T4 GPU** (free, subject to availability), and run the cells.

[Open the CUDA course notebook in Google Colab](https://colab.research.google.com/github/munyaradzimandiwanzira-prog/global-ai-academy/blob/main/notebooks/cuda/cuda-course.ipynb)

In Colab, a cell starting with `!` runs a shell command. Check the GPU first:

```bash
!nvidia-smi          # GPU model, memory, driver and CUDA version
!nvcc --version      # the CUDA compiler
```

```quiz
- q: "Why can a GPU beat a CPU on a large array even though each GPU core is slower?"
  options: ["GPU cores run at a higher clock speed", "It runs thousands of threads at once and hides memory delays by switching between them", "GPUs have no memory latency", "CPUs cannot do floating-point maths"]
  answer: 1
- q: "A program is 95% parallel. Roughly what is the best possible speed-up from a GPU that is infinitely fast at the parallel part?"
  options: ["5x", "20x", "95x", "Unlimited"]
  answer: 1
  explain: "1 / (1 - 0.95) = 20. The serial 5% sets the ceiling."
- q: "Which job is the worst fit for a GPU?"
  options: ["Brightening every pixel of a 4K image", "Multiplying two 4096 x 4096 matrices", "Following a linked list of 1,000 nodes one by one", "Summing 100 million numbers"]
  answer: 2
- q: "What is a CUDA kernel?"
  options: ["The operating system of the GPU", "A function that runs once for each GPU thread you launch", "The CUDA compiler", "A type of GPU memory"]
  answer: 1
```

# Your First Kernel {#first-kernel}

Every CUDA program has two sides:

- The **host**: your CPU and its memory (RAM). Ordinary C++ code runs here.
- The **device**: the GPU and its own separate memory (VRAM).

A kernel is a function marked `__global__`. You call it from the host, and it runs on the device, **once per thread**. Each thread asks "which one am I?" and works on its own piece of data.

## The thread index formula

Threads are grouped into **blocks**, and blocks make up a **grid**. CUDA gives every thread built-in variables:

| Variable | Meaning |
|---|---|
| `threadIdx.x` | This thread's number inside its block (0 … blockDim.x − 1) |
| `blockIdx.x` | This block's number inside the grid |
| `blockDim.x` | Threads per block |
| `gridDim.x` | Blocks in the grid |

The global index, which element this thread owns, is the formula you will write a thousand times:

```cpp
int i = blockIdx.x * blockDim.x + threadIdx.x;
```

> **Memory trick: seats in a stadium.** `blockIdx` is your row, `blockDim` is how many seats per row, `threadIdx` is your seat in that row. Your ticket number is `row × seats_per_row + seat`.

The simulation below plays the role of the GPU: it "launches" 3 blocks of 4 threads and shows which element each thread handles.

```python run title="Simulate a launch: which thread handles which element?"
def launch(grid_dim, block_dim, n):
    """Run a pretend kernel: every (block, thread) pair computes its global index."""
    for block in range(grid_dim):
        line = []
        for thread in range(block_dim):
            i = block * block_dim + thread        # blockIdx.x * blockDim.x + threadIdx.x
            line.append(f"t{thread}->{i}" if i < n else f"t{thread}->skip")
        print(f"block {block}: " + "  ".join(line))

n = 10                     # 10 elements to process
block_dim = 4              # threads per block
grid_dim = (n + block_dim - 1) // block_dim   # round up: 3 blocks
print(f"{grid_dim} blocks x {block_dim} threads = {grid_dim * block_dim} threads for {n} elements\n")
launch(grid_dim, block_dim, n)
```

Two things to notice:

1. `(n + block_dim - 1) // block_dim` is **ceiling division**. It makes enough blocks to cover every element.
2. The launch has **more threads than elements** (12 for 10). The last two must do nothing, which is why every kernel needs a **bounds check**: `if (i < n)`.

## A complete program: adding two vectors

This is the "hello world" of CUDA. Read the comments; every line matters.

```cpp
// file: vector_add.cu
#include <cstdio>
#include <cstdlib>

// Runs on the GPU, once per thread.
__global__ void vectorAdd(const float* a, const float* b, float* c, int n) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;   // which element is mine?
    if (i < n) {                                       // the last block may have spare threads
        c[i] = a[i] + b[i];
    }
}

int main() {
    const int n = 1 << 20;                 // about a million elements
    const size_t bytes = n * sizeof(float);

    // 1. Allocate and fill arrays on the host (CPU)
    float *h_a = (float*)malloc(bytes), *h_b = (float*)malloc(bytes), *h_c = (float*)malloc(bytes);
    for (int i = 0; i < n; i++) { h_a[i] = 1.0f * i; h_b[i] = 2.0f * i; }

    // 2. Allocate arrays on the device (GPU)
    float *d_a, *d_b, *d_c;
    cudaMalloc(&d_a, bytes);
    cudaMalloc(&d_b, bytes);
    cudaMalloc(&d_c, bytes);

    // 3. Copy inputs host -> device
    cudaMemcpy(d_a, h_a, bytes, cudaMemcpyHostToDevice);
    cudaMemcpy(d_b, h_b, bytes, cudaMemcpyHostToDevice);

    // 4. Launch: enough blocks of 256 threads to cover n elements
    int threads = 256;
    int blocks = (n + threads - 1) / threads;
    vectorAdd<<<blocks, threads>>>(d_a, d_b, d_c, n);

    // 5. Copy the result device -> host (this also waits for the kernel to finish)
    cudaMemcpy(h_c, d_c, bytes, cudaMemcpyDeviceToHost);

    // 6. Check a few answers
    int errors = 0;
    for (int i = 0; i < n; i++) if (h_c[i] != 3.0f * i) errors++;
    printf("%d blocks x %d threads, errors: %d, c[12345] = %.1f\n", blocks, threads, errors, h_c[12345]);

    // 7. Free everything
    cudaFree(d_a); cudaFree(d_b); cudaFree(d_c);
    free(h_a); free(h_b); free(h_c);
    return 0;
}
```

Compile and run it in Colab (the notebook has these cells ready):

```bash
%%writefile vector_add.cu
// ...paste the program here...

!nvcc -arch=native -o vector_add vector_add.cu && ./vector_add
```

Expected output: `4096 blocks x 256 threads, errors: 0, c[12345] = 37035.0`.

## The five-step pattern

Almost every CUDA program follows the same shape. Learn it once:

1. **Allocate** on the device: `cudaMalloc`.
2. **Copy in**: `cudaMemcpy(..., cudaMemcpyHostToDevice)`.
3. **Launch**: `kernel<<<blocks, threadsPerBlock>>>(args)`.
4. **Copy out**: `cudaMemcpy(..., cudaMemcpyDeviceToHost)`.
5. **Free**: `cudaFree`.

> **Naming trick:** prefix pointers with `h_` (host) and `d_` (device). The most common beginner crash is passing a host pointer to a kernel, or reading a device pointer on the CPU. The prefix makes the mistake visible.

## Function qualifiers

| Qualifier | Runs on | Called from | Example use |
|---|---|---|---|
| `__global__` | GPU | CPU (and GPU, advanced) | Kernels; must return `void` |
| `__device__` | GPU | GPU only | Helper functions used inside kernels |
| `__host__` | CPU | CPU | Normal functions (the default) |
| `__host__ __device__` | Both | Both | Small maths helpers you want on both sides |

```cpp
// file: qualifiers.cu
#include <cstdio>

__host__ __device__ float square(float x) { return x * x; }   // usable on CPU and GPU

__device__ float clamp01(float x) { return fminf(fmaxf(x, 0.0f), 1.0f); }  // GPU only

__global__ void squareAndClamp(float* v, int n) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    if (i < n) v[i] = clamp01(square(v[i]));
}

int main() {
    printf("square on the CPU too: %.1f\n", square(3.0f));
    return 0;
}
```

## Common first-kernel mistakes

| Mistake | Symptom | Fix |
|---|---|---|
| No `if (i < n)` | Random crashes or wrong values near the end | Always bounds-check |
| `blocks = n / threads` | The last few elements are never computed | Ceiling division: `(n + threads - 1) / threads` |
| More than 1024 threads per block | The kernel silently does not run | Use 128–512 threads per block; check errors (next lesson) |
| Reading `d_c` on the CPU | Segmentation fault | Copy back with `cudaMemcpy` first |
| Forgetting the result copy | All zeros | Kernels write to device memory only |

```exercise
prompt: Complete the global index of this thread.
lang: cpp
code: |
  int i = blockIdx.x * ___ + threadIdx.x;
answers: [blockDim.x]
hint: Row number times seats per row, plus your seat.
```

```exercise
prompt: Launch enough blocks of 256 threads to cover n elements.
lang: cpp
code: |
  int blocks = (n + ___) / 256;
answers: [["255", "256 - 1"]]
hint: Ceiling division adds one less than the divisor before dividing.
```

````challenge
id: cuda-launch-config
title: Plan a launch
difficulty: easy
prompt: |
  Write `launch_config(n, threads_per_block)` that returns a tuple `(blocks, idle_threads)`:

  - `blocks`: the number of blocks needed to cover `n` elements (ceiling division);
  - `idle_threads`: how many launched threads have no element (they fail the bounds check).

  For example, `launch_config(10, 4)` returns `(3, 2)`.
starter: |
  def launch_config(n, threads_per_block):
      pass

  print(launch_config(10, 4))
tests: |
  assert launch_config(10, 4) == (3, 2), launch_config(10, 4)
  assert launch_config(1 << 20, 256) == (4096, 0)
  assert launch_config(1000, 256) == (4, 24)
  assert launch_config(1, 1024) == (1, 1023)
````

```quiz
- q: "With 256 threads per block, which thread handles element 1000?"
  options: ["Block 3, thread 232", "Block 4, thread 0", "Block 3, thread 256", "Block 1000, thread 0"]
  answer: 0
  explain: "3 x 256 + 232 = 1000."
- q: "Why does almost every kernel start with if (i < n)?"
  options: ["To make it faster", "The grid usually has more threads than elements, and the extra threads must not write out of bounds", "CUDA requires an if statement", "To avoid warps"]
  answer: 1
- q: "What does a __global__ function return?"
  options: ["int", "Any type", "void", "A device pointer"]
  answer: 2
- q: "Which call copies results back from the GPU?"
  options: ["cudaMalloc", "cudaMemcpy with cudaMemcpyDeviceToHost", "cudaFree", "kernel<<<1,1>>>"]
  answer: 1
```

# Errors, Synchronisation and Unified Memory {#errors-memory}

CUDA does not shout when something goes wrong. A kernel launched with an invalid configuration **simply does not run**, and your program happily prints zeros. Professional CUDA code checks every call.

## Kernel launches are asynchronous

When the CPU launches a kernel, it **does not wait**. The launch is queued and the CPU carries on. It only waits when it must, for example at a `cudaMemcpy` back to the host or an explicit `cudaDeviceSynchronize()`.

That has two consequences:

1. **Errors arrive late.** A bad memory access inside a kernel is only reported at the *next* call that waits.
2. **Timing with a CPU clock is wrong** unless you synchronise first. (Lesson 8 shows the right way, with events.)

## The error-checking macro

Every serious CUDA codebase has some version of this:

```cpp
// file: check.cu
#include <cstdio>
#include <cstdlib>

#define CUDA_CHECK(call)                                                         \
    do {                                                                         \
        cudaError_t err_ = (call);                                               \
        if (err_ != cudaSuccess) {                                               \
            fprintf(stderr, "CUDA error %s at %s:%d: %s\n", cudaGetErrorName(err_), \
                    __FILE__, __LINE__, cudaGetErrorString(err_));               \
            exit(EXIT_FAILURE);                                                  \
        }                                                                        \
    } while (0)

__global__ void fill(float* v, int n, float value) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    if (i < n) v[i] = value;
}

int main() {
    const int n = 1000;
    float* d_v;
    CUDA_CHECK(cudaMalloc(&d_v, n * sizeof(float)));

    // A deliberate mistake: 2048 threads per block is over the limit of 1024.
    fill<<<1, 2048>>>(d_v, n, 1.0f);
    cudaError_t launch = cudaGetLastError();             // catches bad launch configurations
    printf("launch with 2048 threads: %s\n", cudaGetErrorString(launch));

    fill<<<(n + 255) / 256, 256>>>(d_v, n, 1.0f);
    CUDA_CHECK(cudaGetLastError());                      // the launch itself was valid
    CUDA_CHECK(cudaDeviceSynchronize());                 // errors while the kernel ran
    printf("launch with 256 threads: ok\n");

    CUDA_CHECK(cudaFree(d_v));
    return 0;
}
```

Expected output on a GPU: `launch with 2048 threads: invalid configuration argument`, then `launch with 256 threads: ok`.

> **The two-check rule:** after every launch, `cudaGetLastError()` catches **launch** errors (bad sizes, too much shared memory). `cudaDeviceSynchronize()` returns **execution** errors (out-of-bounds access, illegal instruction). In production you keep the first always and the second in debug builds, because synchronising slows things down.

For memory bugs, run your program under **compute-sanitizer**, NVIDIA's memory checker. It reports the exact kernel, thread and address of an out-of-bounds access:

```bash
!compute-sanitizer ./vector_add
```

## Unified memory: one pointer for both sides

Copying by hand is explicit and fast, but verbose. **Unified memory** gives you one pointer that works on both CPU and GPU; the driver moves pages to wherever they are used.

```cpp
// file: unified.cu
#include <cstdio>

__global__ void doubleIt(float* v, int n) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    if (i < n) v[i] *= 2.0f;
}

int main() {
    const int n = 1 << 20;
    float* v;
    cudaMallocManaged(&v, n * sizeof(float));      // visible to CPU and GPU

    for (int i = 0; i < n; i++) v[i] = 1.0f;       // written on the CPU
    doubleIt<<<(n + 255) / 256, 256>>>(v, n);      // used on the GPU
    cudaDeviceSynchronize();                        // MUST wait before the CPU reads
    printf("v[0] = %.1f, v[n-1] = %.1f\n", v[0], v[n - 1]);

    cudaFree(v);
    return 0;
}
```

| | Explicit `cudaMalloc` + `cudaMemcpy` | Unified `cudaMallocManaged` |
|---|---|---|
| Code | Longer | Shorter |
| Control over transfers | Full | The driver decides (can be tuned with prefetch hints) |
| Typical speed | Best | Can be slower because of page faults on first touch |
| Good for | Production kernels | Learning, prototypes, complex data structures |

> **Hint:** the classic unified-memory bug is forgetting `cudaDeviceSynchronize()` before the CPU reads the result. The kernel is still running, so you read old values.

## The cost of copying

The link between CPU and GPU (PCIe) is **much** slower than the GPU's own memory. On a T4, device memory runs at about 320 GB/s, while a PCIe 3.0 ×16 link is about 16 GB/s in theory and closer to 12 GB/s in practice.

```python run title="Is it worth sending this job to the GPU?"
PCIE_GBPS = 12        # realistic host<->device copy speed
GPU_GBPS = 320        # T4 device-memory bandwidth
CPU_GBPS = 20         # a typical laptop's memory bandwidth

def times_ms(n, passes):
    """Add two float arrays `passes` times. Each pass reads 2 arrays and writes 1."""
    mb = n * 4 / 1e6
    copy = (2 * mb + mb) / PCIE_GBPS                 # copy a, b in and c out (ms, since MB / GB/s = ms)
    gpu = passes * 3 * mb / GPU_GBPS
    cpu = passes * 3 * mb / CPU_GBPS
    return cpu, copy + gpu

print("elements   passes |  CPU ms | GPU ms incl. copies | winner")
for n, passes in [(10_000, 1), (10_000_000, 1), (10_000_000, 10), (10_000_000, 100)]:
    cpu, gpu = times_ms(n, passes)
    print(f"{n:>10,} {passes:>6} | {cpu:7.2f} | {gpu:19.2f} | {'GPU' if gpu < cpu else 'CPU'}")
```

The lesson: **one cheap operation is not worth the trip**. Copy the data once, do many operations on the GPU, and copy back once. That is exactly what PyTorch does when you keep tensors on `"cuda"` for a whole training loop.

```exercise
prompt: Wait for the GPU to finish before the CPU reads unified memory.
lang: cpp
code: |
  doubleIt<<<blocks, 256>>>(v, n);
  cuda___();
  printf("%f\n", v[0]);
answers: [DeviceSynchronize]
```

```quiz
- q: "Your kernel launch had 2048 threads per block. What happens?"
  options: ["CUDA splits it into two blocks", "The kernel does not run; cudaGetLastError reports an invalid configuration", "It runs slower", "The GPU crashes"]
  answer: 1
- q: "Why can a CPU timer report that a kernel took 0.01 ms when it really took 50 ms?"
  options: ["Kernel launches are asynchronous; the CPU did not wait", "CPU timers are broken", "Kernels finish instantly", "The GPU runs ahead in time"]
  answer: 0
- q: "Which tool finds out-of-bounds memory accesses inside kernels?"
  options: ["nvidia-smi", "compute-sanitizer", "nvcc", "cudaMemcpy"]
  answer: 1
- q: "What is the main cost of sending a tiny array to the GPU for one addition?"
  options: ["Kernel compile time", "The PCIe copy, which is far slower than the work itself", "GPU memory is full", "Warps"]
  answer: 1
```

# Grids, Blocks, Warps and 2D Data {#indexing}

Images, matrices and video frames are 2D. CUDA lets you lay out threads in up to three dimensions with the `dim3` type, so each thread can own one pixel or one matrix cell.

## 2D indexing

```cpp
dim3 threads(16, 16);                                   // 256 threads per block, as a 16 x 16 tile
dim3 blocks((width + 15) / 16, (height + 15) / 16);     // enough tiles to cover the image
kernel<<<blocks, threads>>>(...);

// inside the kernel
int x = blockIdx.x * blockDim.x + threadIdx.x;          // column
int y = blockIdx.y * blockDim.y + threadIdx.y;          // row
if (x < width && y < height) {
    int idx = y * width + x;                            // row-major position in memory
    ...
}
```

> **Memory trick: x is across, y is down.** `x` follows the columns (left to right), `y` follows the rows (top to bottom). In memory a row is contiguous, so the position is `row × width + column`: `y * width + x`. Mixing these up gives a transposed or scrambled image.

A full program: turn a colour image (RGB bytes) into greyscale, one thread per pixel.

```cpp
// file: grayscale.cu
#include <cstdio>
#include <cstdlib>

__global__ void toGray(const unsigned char* rgb, unsigned char* gray, int width, int height) {
    int x = blockIdx.x * blockDim.x + threadIdx.x;
    int y = blockIdx.y * blockDim.y + threadIdx.y;
    if (x >= width || y >= height) return;            // early exit works as a bounds check too

    int idx = y * width + x;
    unsigned char r = rgb[3 * idx], g = rgb[3 * idx + 1], b = rgb[3 * idx + 2];
    gray[idx] = (unsigned char)(0.299f * r + 0.587f * g + 0.114f * b);  // perceived brightness
}

int main() {
    const int width = 1920, height = 1080, pixels = width * height;
    unsigned char *h_rgb = (unsigned char*)malloc(3 * pixels), *h_gray = (unsigned char*)malloc(pixels);
    for (int i = 0; i < pixels; i++) { h_rgb[3 * i] = 255; h_rgb[3 * i + 1] = 128; h_rgb[3 * i + 2] = 0; }  // orange

    unsigned char *d_rgb, *d_gray;
    cudaMalloc(&d_rgb, 3 * pixels);
    cudaMalloc(&d_gray, pixels);
    cudaMemcpy(d_rgb, h_rgb, 3 * pixels, cudaMemcpyHostToDevice);

    dim3 threads(16, 16);
    dim3 blocks((width + threads.x - 1) / threads.x, (height + threads.y - 1) / threads.y);
    toGray<<<blocks, threads>>>(d_rgb, d_gray, width, height);
    cudaMemcpy(h_gray, d_gray, pixels, cudaMemcpyDeviceToHost);

    printf("grid %d x %d blocks, gray value of an orange pixel: %d\n", blocks.x, blocks.y, h_gray[0]);
    cudaFree(d_rgb); cudaFree(d_gray); free(h_rgb); free(h_gray);
    return 0;
}
```

## Warps: the real unit of execution

The GPU does not run threads one by one. It runs them in groups of **32 called warps**. All 32 threads of a warp execute the **same instruction at the same time** on different data. This model is called **SIMT**: single instruction, multiple threads.

Three practical rules follow from warps:

1. **Choose block sizes that are multiples of 32** (128, 256, 512). A block of 100 threads still occupies 4 warps, wasting 28 lanes.
2. **Avoid branches that split a warp.** If half a warp takes the `if` and half takes the `else`, the warp runs *both* paths one after the other with half its threads switched off. This is called **warp divergence**.
3. **Neighbouring threads should touch neighbouring memory** (next lesson).

```python run title="Warp divergence: what does each branch pattern cost?"
WARP = 32

def warp_cost(condition, n_threads=256, cost_if=10, cost_else=10):
    """Cycles to run an if/else across a block, warp by warp."""
    total = 0
    for w in range(0, n_threads, WARP):
        lanes = range(w, w + WARP)
        takes_if = any(condition(t) for t in lanes)
        takes_else = any(not condition(t) for t in lanes)
        total += (cost_if if takes_if else 0) + (cost_else if takes_else else 0)
    return total

patterns = {
    "if (t < 128)           whole warps agree": lambda t: t < 128,
    "if (t % 2 == 0)        split inside every warp": lambda t: t % 2 == 0,
    "if ((t / 32) % 2 == 0) alternate whole warps": lambda t: (t // 32) % 2 == 0,
    "if (t % 64 < 48)       half the warps split": lambda t: t % 64 < 48,
}
for name, cond in patterns.items():
    print(f"{name}: {warp_cost(cond):4d} cycles")
print("(no divergence at all would be 8 warps x 10 = 80 cycles)")
```

> **Concept trick: branch on the warp, not the thread.** `if (threadIdx.x % 2 == 0)` splits every warp. `if ((threadIdx.x / 32) % 2 == 0)` gives the same amount of work to whole warps and costs nothing extra.

## Grid-stride loops: one kernel, any size

Instead of launching exactly one thread per element, a **grid-stride loop** lets a fixed number of threads walk through any amount of data. It is the professional default.

```cpp
// file: grid_stride.cu
#include <cstdio>

__global__ void saxpy(int n, float a, const float* x, float* y) {
    // Each thread starts at its global index and jumps by the total number of threads.
    for (int i = blockIdx.x * blockDim.x + threadIdx.x; i < n; i += blockDim.x * gridDim.x) {
        y[i] = a * x[i] + y[i];
    }
}

int main() {
    const int n = 10'000'000;
    float *x, *y;
    cudaMallocManaged(&x, n * sizeof(float));
    cudaMallocManaged(&y, n * sizeof(float));
    for (int i = 0; i < n; i++) { x[i] = 1.0f; y[i] = 2.0f; }

    int device, sms;
    cudaGetDevice(&device);
    cudaDeviceGetAttribute(&sms, cudaDevAttrMultiProcessorCount, device);
    saxpy<<<32 * sms, 256>>>(n, 3.0f, x, y);       // a few blocks per SM is plenty
    cudaDeviceSynchronize();

    printf("SMs: %d, y[0] = %.1f, y[n-1] = %.1f\n", sms, y[0], y[n - 1]);
    cudaFree(x); cudaFree(y);
    return 0;
}
```

Why it is better: the launch size no longer depends on `n`, each thread does several elements (less launch overhead per element), and the same kernel works for 10 elements or 10 billion.

```python run title="Which elements does each thread visit in a grid-stride loop?"
n = 20
grid_dim, block_dim = 2, 4            # only 8 threads for 20 elements
stride = grid_dim * block_dim
for block in range(grid_dim):
    for thread in range(block_dim):
        start = block * block_dim + thread
        print(f"block {block} thread {thread}: elements {list(range(start, n, stride))}")
```

## Hardware limits worth memorising

| Limit | Value (most NVIDIA GPUs since 2017) |
|---|---|
| Threads per warp | 32 |
| Max threads per block | 1024 |
| Max block dimensions | 1024 × 1024 × 64 (but the product must be ≤ 1024) |
| Max grid size in x | 2³¹ − 1 blocks |
| Static shared memory per block | 48 KB (more available on request on newer GPUs) |

Your GPU can tell you its own numbers:

```cpp
// file: device_query.cu
#include <cstdio>

int main() {
    cudaDeviceProp p;
    cudaGetDeviceProperties(&p, 0);
    printf("%s, compute capability %d.%d\n", p.name, p.major, p.minor);
    printf("SMs: %d, warp size: %d, max threads per block: %d\n", p.multiProcessorCount, p.warpSize, p.maxThreadsPerBlock);
    printf("Global memory: %.1f GB, shared memory per block: %zu KB\n", p.totalGlobalMem / 1e9, p.sharedMemPerBlock / 1024);
    return 0;
}
```

```exercise
prompt: Compute the row-major position of pixel (x, y).
lang: cpp
code: |
  int idx = y * ___ + x;
answers: [width]
```

```exercise
prompt: Complete the grid-stride step.
lang: cpp
code: |
  for (int i = blockIdx.x * blockDim.x + threadIdx.x; i < n; i += blockDim.x * ___)
answers: [gridDim.x]
hint: The step is the total number of threads in the grid.
```

```quiz
- q: "How many threads are in a warp on NVIDIA GPUs?"
  options: ["8", "16", "32", "1024"]
  answer: 2
- q: "Which branch causes warp divergence?"
  options: ["if (blockIdx.x == 0)", "if (threadIdx.x % 2 == 0)", "if ((threadIdx.x / 32) == 1)", "if (n > 100)"]
  answer: 1
  explain: "Even and odd threads sit in the same warp, so every warp runs both paths."
- q: "A block of 100 threads occupies how many warps?"
  options: ["3", "4", "100", "1"]
  answer: 1
- q: "Why prefer a grid-stride loop?"
  options: ["It avoids bounds checks", "One launch size works for any amount of data, and each thread handles several elements", "It uses more blocks", "It is required for 2D data"]
  answer: 1
```

# The Memory Hierarchy and Coalescing {#memory-hierarchy}

Most kernels are not limited by maths. They are limited by **how fast data arrives**. Understanding GPU memory is the single biggest step from "it works" to "it's fast".

## The levels

| Memory | Where | Who sees it | Rough speed | Size (T4) |
|---|---|---|---|---|
| **Registers** | Inside each SM | One thread | Fastest | 64K 32-bit registers per SM |
| **Shared memory** | Inside each SM | All threads of one block | About as fast as L1 cache | Up to 64 KB per SM |
| **L1 / L2 cache** | SM / whole chip | Automatic | Fast | L2: 4 MB |
| **Global memory** | GPU board (GDDR6 / HBM) | All threads, and the host via copies | Slow per access, ~320 GB/s total | 16 GB |
| **Constant memory** | Global, with a cache | All threads, read-only | Fast when all threads read the same address | 64 KB |

> **Memory trick: desk, shared table, library.** Registers are what's in your hands. Shared memory is the table your team sits around. Global memory is the library across town: huge, but every trip is slow, so you bring back a full box of books each time, not one page.

## Coalescing: bring back a full box

Global memory is read in chunks (32-byte **sectors**, grouped into 128-byte lines). When the 32 threads of a warp read **32 consecutive floats**, the hardware fetches 128 bytes in 4 sectors and every byte is used. This is a **coalesced** access. When threads read addresses far apart, each one drags in a whole sector for 4 useful bytes.

The simulator counts sectors for one warp under different access patterns:

```python run title="Count memory sectors for one warp's load"
SECTOR = 32          # bytes per memory transaction sector
FLOAT = 4            # bytes per float

def sectors(addresses):
    return len({a // SECTOR for a in addresses})

def report(name, index_of_lane):
    addrs = [index_of_lane(lane) * FLOAT for lane in range(32)]
    s = sectors(addrs)
    useful = 32 * FLOAT
    print(f"{name:<38} {s:3d} sectors, {useful / (s * SECTOR):6.1%} of fetched bytes used")

report("a[i]              (consecutive)", lambda lane: lane)
report("a[i + 1]          (shifted by one)", lambda lane: lane + 1)
report("a[2 * i]          (stride 2)", lambda lane: 2 * lane)
report("a[32 * i]         (stride 32)", lambda lane: 32 * lane)
report("m[i][col], width 1024 (down a column)", lambda lane: lane * 1024)
report("a[0]              (all the same)", lambda lane: 0)
```

Notice that reading **down a column** of a row-major matrix is the worst case: each thread hits a different row, far apart in memory.

## Array of structures vs structure of arrays

This is the most common real-world coalescing problem:

```cpp
// Array of Structures (AoS): natural to write, bad for GPUs
struct Particle { float x, y, z, mass; };
Particle* particles;          // thread i reads particles[i].x  -> stride of 16 bytes

// Structure of Arrays (SoA): every field is its own contiguous array
struct Particles { float *x, *y, *z, *mass; };
Particles p;                  // thread i reads p.x[i]           -> consecutive, coalesced
```

```python run title="AoS vs SoA: sectors to read every particle's x"
SECTOR, FLOAT, FIELDS = 32, 4, 4
aos = {(lane * FIELDS * FLOAT) // SECTOR for lane in range(32)}   # x of particle i at 16*i
soa = {(lane * FLOAT) // SECTOR for lane in range(32)}            # x[i] at 4*i
print(f"AoS: {len(aos)} sectors   SoA: {len(soa)} sectors   -> SoA moves {len(aos) / len(soa):.0f}x less data")
```

> **Concept trick: "threads across, memory across".** Make `threadIdx.x` move along the **fastest-changing** index of your array (the last index in C). If consecutive threads walk across consecutive addresses, you are coalesced.

## Example: matrix transpose

A transpose reads rows and writes columns, so one of the two is always uncoalesced in the naive version. The fix, using shared memory as a staging area, is in the next lesson; here is the naive kernel to compare against:

```cpp
// file: transpose_naive.cu
#include <cstdio>

// in is rows x cols, out is cols x rows
__global__ void transposeNaive(const float* in, float* out, int rows, int cols) {
    int c = blockIdx.x * blockDim.x + threadIdx.x;
    int r = blockIdx.y * blockDim.y + threadIdx.y;
    if (r < rows && c < cols) {
        out[c * rows + r] = in[r * cols + c];   // read is coalesced, write jumps by `rows`
    }
}

int main() {
    const int rows = 2048, cols = 2048;
    float *in, *out;
    cudaMallocManaged(&in, rows * cols * sizeof(float));
    cudaMallocManaged(&out, rows * cols * sizeof(float));
    for (int i = 0; i < rows * cols; i++) in[i] = (float)i;

    dim3 t(32, 8), b((cols + 31) / 32, (rows + 7) / 8);
    transposeNaive<<<b, t>>>(in, out, rows, cols);
    cudaDeviceSynchronize();
    printf("in[1][2] = %.0f, out[2][1] = %.0f\n", in[1 * cols + 2], out[2 * rows + 1]);
    cudaFree(in); cudaFree(out);
    return 0;
}
```

## Constant memory and read-only data

Small, read-only values that **every thread reads at the same time** (filter weights, lookup tables) belong in constant memory:

```cpp
__constant__ float kernel5[5];                                 // declared at file scope
cudaMemcpyToSymbol(kernel5, h_weights, 5 * sizeof(float));     // host copies it in once
```

For general read-only arrays, mark pointers `const float* __restrict__`. That tells the compiler nothing else writes to them, which lets it use the read-only cache.

```quiz
- q: "A warp reads a[i] for 32 consecutive i (floats). How many 32-byte sectors?"
  options: ["1", "4", "32", "128"]
  answer: 1
  explain: "32 floats x 4 bytes = 128 bytes = 4 sectors, all fully used."
- q: "Which layout is better for a GPU kernel where thread i reads only the x of particle i?"
  options: ["Array of structures", "Structure of arrays", "They are the same", "A linked list"]
  answer: 1
- q: "Which memory is shared by all threads in one block?"
  options: ["Registers", "Shared memory", "Constant memory only", "Host memory"]
  answer: 1
- q: "Reading down a column of a row-major matrix with consecutive threads is..."
  options: ["Perfectly coalesced", "Uncoalesced: each thread touches a different, distant sector", "Faster than reading a row", "Impossible in CUDA"]
  answer: 1
```

# Shared Memory and Tiled Matrix Multiply {#shared-memory}

Matrix multiply is **the** workload of AI: every linear layer and every attention head is one. It is also the classic lesson in shared memory, because the naive version reads the same numbers from slow global memory again and again.

## The naive kernel

Each thread computes one output `C[row][col]` as a dot product of a row of A and a column of B:

```cpp
__global__ void matmulNaive(const float* A, const float* B, float* C, int N) {
    int row = blockIdx.y * blockDim.y + threadIdx.y;
    int col = blockIdx.x * blockDim.x + threadIdx.x;
    if (row < N && col < N) {
        float sum = 0.0f;
        for (int k = 0; k < N; k++) sum += A[row * N + k] * B[k * N + col];
        C[row * N + col] = sum;
    }
}
```

For N × N matrices, every thread reads 2N numbers from global memory, so the whole kernel performs **2N³ global reads**. But A and B only contain 2N² numbers. Each number is fetched **N times**.

## Tiling: load once, use many times

Split the matrices into square **tiles** (for example 16 × 16). A block of 16 × 16 threads:

1. Loads one tile of A and one tile of B into **shared memory**, each thread loading one element of each.
2. Calls `__syncthreads()` so nobody reads a tile before it is fully loaded.
3. Each thread multiplies its row of the A tile by its column of the B tile (16 steps, all from fast shared memory).
4. Calls `__syncthreads()` again before the tiles are overwritten, then slides to the next pair of tiles.

```sketch
title: One block computes one output tile
caption: The block walks a strip of A's tiles and a strip of B's tiles, staging each pair in shared memory.
cellW: 190
cellH: 110
nodes:
  - id: a
    label: "A: row of tiles"
    sub: walk left to right
    col: 0
    row: 0
    tone: sky
  - id: b
    label: "B: column of tiles"
    sub: walk top to bottom
    col: 0
    row: 2
    tone: sky
  - id: s
    label: Shared memory
    sub: "two 16 x 16 tiles"
    col: 1.6
    row: 1
    shape: db
    tone: gold
  - id: c
    label: "C: one output tile"
    sub: one sum per thread, in a register
    col: 3.6
    row: 1
    shape: round
    tone: teal
edges:
  - from: a
    to: s
    label: load tile
  - from: b
    to: s
    label: load tile
  - from: s
    to: c
    label: multiply-add
```

```cpp
// file: matmul_tiled.cu
#include <cstdio>
#include <cstdlib>
#include <cmath>

#define TILE 16

__global__ void matmulTiled(const float* A, const float* B, float* C, int N) {
    __shared__ float As[TILE][TILE];
    __shared__ float Bs[TILE][TILE];

    int row = blockIdx.y * TILE + threadIdx.y;
    int col = blockIdx.x * TILE + threadIdx.x;
    float sum = 0.0f;

    for (int t = 0; t < (N + TILE - 1) / TILE; t++) {
        // Each thread loads one element of each tile (0 if outside the matrix).
        int aCol = t * TILE + threadIdx.x;
        int bRow = t * TILE + threadIdx.y;
        As[threadIdx.y][threadIdx.x] = (row < N && aCol < N) ? A[row * N + aCol] : 0.0f;
        Bs[threadIdx.y][threadIdx.x] = (bRow < N && col < N) ? B[bRow * N + col] : 0.0f;
        __syncthreads();                                   // tiles fully loaded

        for (int k = 0; k < TILE; k++) sum += As[threadIdx.y][k] * Bs[k][threadIdx.x];
        __syncthreads();                                   // everyone done before the next load
    }
    if (row < N && col < N) C[row * N + col] = sum;
}

int main() {
    const int N = 1000;                        // deliberately not a multiple of 16
    size_t bytes = (size_t)N * N * sizeof(float);
    float *A, *B, *C;
    cudaMallocManaged(&A, bytes); cudaMallocManaged(&B, bytes); cudaMallocManaged(&C, bytes);
    for (int i = 0; i < N * N; i++) { A[i] = 1.0f; B[i] = 0.5f; }

    dim3 threads(TILE, TILE), blocks((N + TILE - 1) / TILE, (N + TILE - 1) / TILE);
    matmulTiled<<<blocks, threads>>>(A, B, C, N);
    cudaDeviceSynchronize();

    // Every entry should be N * 1.0 * 0.5
    double maxErr = 0;
    for (int i = 0; i < N * N; i++) maxErr = fmax(maxErr, fabs(C[i] - 0.5 * N));
    printf("C[0] = %.1f, max error = %.3g\n", C[0], maxErr);
    cudaFree(A); cudaFree(B); cudaFree(C);
    return 0;
}
```

## Prove the tiling idea in Python

The simulation below performs the same tile-by-tile algorithm with NumPy, checks the answer against `A @ B`, and counts global-memory reads for naive and tiled versions.

```python run title="Tiled matrix multiply: same answer, far fewer global reads"
import numpy as np

def tiled_matmul(A, B, tile):
    N = A.shape[0]
    C = np.zeros((N, N))
    global_reads = 0
    for bi in range(0, N, tile):              # each (bi, bj) is one thread block
        for bj in range(0, N, tile):
            acc = np.zeros((tile, tile))      # one register per thread
            for t in range(0, N, tile):       # slide along the shared dimension
                As = A[bi:bi + tile, t:t + tile]   # "load into shared memory"
                Bs = B[t:t + tile, bj:bj + tile]
                global_reads += As.size + Bs.size
                acc += As @ Bs                # all reads now come from shared memory
            C[bi:bi + tile, bj:bj + tile] = acc
    return C, global_reads

rng = np.random.default_rng(0)
N = 64
A, B = rng.standard_normal((N, N)), rng.standard_normal((N, N))
naive_reads = 2 * N ** 3
for tile in (4, 8, 16, 32):
    C, reads = tiled_matmul(A, B, tile)
    print(f"tile {tile:2d}: correct={np.allclose(C, A @ B)}  global reads {reads:>7,}  ({naive_reads / reads:.0f}x fewer than naive {naive_reads:,})")
```

The pattern: a tile of size T cuts global reads by a factor of **T**. Bigger tiles help until shared memory or registers run out.

## `__syncthreads()` rules

- It is a barrier for **all threads in the block**. Every thread must reach the same `__syncthreads()`.
- **Never put it inside a branch that some threads skip.** The block then waits forever (a deadlock) or behaves unpredictably.
- You need one **after loading** (so reads see complete data) and one **after using** (so the next load does not overwrite data still being read).

> **Memory trick: "load, sync, compute, sync".** Say it every time you write a tiled loop.

## Bank conflicts

Shared memory is split into **32 banks**, each 4 bytes wide. If the 32 threads of a warp hit 32 different banks, the access takes one step. If several threads hit **different addresses in the same bank**, the accesses happen one after another.

```python run title="Bank conflicts in a 32 x 32 tile, and the +1 padding fix"
BANKS = 32

def worst_conflict(width, read_column):
    """How many threads of a warp collide on one bank?"""
    banks = {}
    for lane in range(32):
        r, c = (lane, 0) if read_column else (0, lane)   # column read vs row read
        word = r * width + c
        banks.setdefault(word % BANKS, set()).add(word)
    return max(len(words) for words in banks.values())

for width in (32, 33):
    print(f"tile[32][{width}]: row read -> {worst_conflict(width, False)}-way, column read -> {worst_conflict(width, True)}-way")
```

A column read of a `[32][32]` tile puts all 32 threads in the same bank: a 32-way conflict. Declaring the tile `[32][33]` shifts each row by one bank, and the conflict disappears. This one-character trick is in almost every fast transpose and matmul kernel.

```exercise
prompt: Add the barrier that stops threads reading a tile before it is fully loaded.
lang: cpp
code: |
  As[threadIdx.y][threadIdx.x] = A[row * N + aCol];
  Bs[threadIdx.y][threadIdx.x] = B[bRow * N + col];
  ___();
answers: [__syncthreads]
```

```exercise
prompt: Pad the shared tile to avoid bank conflicts on column reads.
lang: cpp
code: |
  __shared__ float tile[32][___];
answers: ["33"]
```

````challenge
id: cuda-tile-reads
title: Count the global reads
difficulty: medium
prompt: |
  Write `global_reads(N, tile)` for square N x N matrices, where `N` is a multiple of `tile`. Return a tuple `(naive, tiled, ratio)`:

  - `naive`: global reads of the naive kernel, `2 * N**3`;
  - `tiled`: global reads of the tiled kernel. There are `(N // tile) ** 2` blocks; each loads `N // tile` pairs of tiles, and each pair is `2 * tile * tile` numbers;
  - `ratio`: `naive // tiled`.
starter: |
  def global_reads(N, tile):
      pass

  print(global_reads(64, 16))
tests: |
  assert global_reads(64, 16) == (524288, 32768, 16), global_reads(64, 16)
  assert global_reads(1024, 32)[2] == 32
  assert global_reads(4096, 16) == (2 * 4096 ** 3, 2 * 4096 ** 3 // 16, 16)
````

```quiz
- q: "In the naive N x N matmul, how many times is each element of A read from global memory?"
  options: ["Once", "N times", "N squared times", "Twice"]
  answer: 1
- q: "Why does a tiled kernel need __syncthreads() after computing with the tiles, not only after loading?"
  options: ["To flush registers", "So the next loop's loads do not overwrite tiles other threads are still reading", "It is optional", "To launch the next block"]
  answer: 1
- q: "Where is it NOT safe to call __syncthreads()?"
  options: ["At the start of a kernel", "Inside an if that only some threads of the block take", "Inside a for loop that all threads run", "After a shared-memory write"]
  answer: 1
- q: "What does padding a shared tile from [32][32] to [32][33] fix?"
  options: ["Coalescing", "Bank conflicts on column access", "Warp divergence", "Register spills"]
  answer: 1
```

# Reductions, Atomics and Warp Shuffles {#reductions}

Adding up a million numbers sounds trivial, but it is the classic parallel puzzle: every thread wants to add into **the same** total. Doing that wrongly gives answers that change from run to run.

## The race condition

`total += x` is really three steps: read `total`, add, write it back. If two threads read the same old value, one of the updates is lost.

```python run title="Simulate a race: 4 threads each add 1, 1,000 times, without protection"
import random

random.seed(7)

def run(atomic):
    total = 0
    pending = []                      # (thread, value it read) waiting to be written back
    work = [1000] * 4                 # each thread still has 1,000 increments to do
    while any(work) or pending:
        if pending and random.random() < 0.5:
            t, read = pending.pop(random.randrange(len(pending)))
            total = read + 1           # write back read + 1, overwriting any newer value
            continue
        t = random.choice([i for i, w in enumerate(work) if w] or [None])
        if t is None:
            continue
        work[t] -= 1
        if atomic:
            total += 1                 # read-add-write as one indivisible step
        else:
            pending.append((t, total)) # read now, write later
    return total

print("expected      :", 4 * 1000)
print("without atomic:", run(atomic=False), "(updates were lost)")
print("with atomic   :", run(atomic=True))
```

## Option 1: atomics

`atomicAdd(&total, x)` performs the read-add-write as one indivisible operation. It is correct but **every thread queues on one address**, so it is slow when millions of threads hit it.

```cpp
__global__ void sumAtomic(const float* v, int n, float* total) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    if (i < n) atomicAdd(total, v[i]);      // correct, but a million threads share one address
}
```

## Option 2: a tree reduction in shared memory

Each block sums its own part in shared memory, halving the number of active threads each step, then adds **one** number per block to the total.

```python run title="A block of 8 threads reduces in log2(8) = 3 steps"
values = [3, 1, 4, 1, 5, 9, 2, 6]
shared = values[:]
stride = len(shared) // 2
step = 1
while stride > 0:
    for tid in range(stride):              # only threads tid < stride work this step
        shared[tid] += shared[tid + stride]
    print(f"step {step} (stride {stride}): {shared[:stride]}")
    stride //= 2
    step += 1
print("block sum:", shared[0], " check:", sum(values))
```

The same idea in CUDA:

```cpp
// file: reduce.cu
#include <cstdio>

#define BLOCK 256

__global__ void sumShared(const float* v, int n, float* total) {
    __shared__ float s[BLOCK];
    int tid = threadIdx.x;
    int i = blockIdx.x * blockDim.x + tid;
    s[tid] = (i < n) ? v[i] : 0.0f;                    // pad with zeros past the end
    __syncthreads();

    for (int stride = blockDim.x / 2; stride > 0; stride >>= 1) {
        if (tid < stride) s[tid] += s[tid + stride];    // the condition is uniform per warp until stride < 32
        __syncthreads();                                 // outside the if: every thread reaches it
    }
    if (tid == 0) atomicAdd(total, s[0]);               // one atomic per block, not per element
}

int main() {
    const int n = 1 << 22;
    float *v, *total;
    cudaMallocManaged(&v, n * sizeof(float));
    cudaMallocManaged(&total, sizeof(float));
    for (int i = 0; i < n; i++) v[i] = 1.0f;
    *total = 0.0f;

    sumShared<<<(n + BLOCK - 1) / BLOCK, BLOCK>>>(v, n, total);
    cudaDeviceSynchronize();
    printf("sum = %.0f (expected %d)\n", *total, n);
    cudaFree(v); cudaFree(total);
    return 0;
}
```

## Option 3: warp shuffles

Threads in the same warp can read each other's registers directly with **shuffle** instructions, with no shared memory and no `__syncthreads()`. `__shfl_down_sync(mask, value, offset)` returns the value held by the thread `offset` lanes further on.

```cpp
__inline__ __device__ float warpSum(float v) {
    for (int offset = 16; offset > 0; offset >>= 1)
        v += __shfl_down_sync(0xffffffff, v, offset);   // 0xffffffff: all 32 lanes take part
    return v;                                           // lane 0 now holds the warp's total
}
```

```python run title="Warp shuffle reduction: 32 lanes in 5 steps, no shared memory"
lanes = list(range(1, 33))             # each lane holds one value: 1..32
offset = 16
while offset:
    lanes = [lanes[i] + (lanes[i + offset] if i + offset < 32 else 0) for i in range(32)]
    print(f"offset {offset:2d}: lane 0 = {lanes[0]}")
    offset //= 2
print("warp total:", lanes[0], " check:", sum(range(1, 33)))
```

A modern reduction combines both: each warp reduces with shuffles, the 8 warp totals go into a tiny shared array, and the first warp reduces those.

```cpp
// file: reduce_warp.cu
#include <cstdio>

__inline__ __device__ float warpSum(float v) {
    for (int offset = 16; offset > 0; offset >>= 1) v += __shfl_down_sync(0xffffffff, v, offset);
    return v;
}

__global__ void sumWarp(const float* v, int n, float* total) {
    __shared__ float warpTotals[32];                       // up to 1024 threads = 32 warps
    float x = 0.0f;
    for (int i = blockIdx.x * blockDim.x + threadIdx.x; i < n; i += blockDim.x * gridDim.x) x += v[i];

    int lane = threadIdx.x % 32, warp = threadIdx.x / 32;
    x = warpSum(x);                                        // step 1: inside each warp
    if (lane == 0) warpTotals[warp] = x;
    __syncthreads();

    if (warp == 0) {                                       // step 2: the first warp adds the warp totals
        x = (lane < blockDim.x / 32) ? warpTotals[lane] : 0.0f;
        x = warpSum(x);
        if (lane == 0) atomicAdd(total, x);
    }
}

int main() {
    const int n = 1 << 24;
    float *v, *total;
    cudaMallocManaged(&v, n * sizeof(float));
    cudaMallocManaged(&total, sizeof(float));
    for (int i = 0; i < n; i++) v[i] = 0.5f;
    *total = 0.0f;
    sumWarp<<<256, 256>>>(v, n, total);
    cudaDeviceSynchronize();
    printf("sum = %.0f (expected %.0f)\n", *total, 0.5 * n);
    cudaFree(v); cudaFree(total);
    return 0;
}
```

| Method | Global atomics | Barriers | Typical use |
|---|---|---|---|
| `atomicAdd` per element | n | 0 | Rare events (counters, histograms with few hits) |
| Shared-memory tree | 1 per block | log₂(block size) | The textbook version |
| Warp shuffles + shared | 1 per block | 1 | What libraries such as CUB use |

> **Floating-point hint:** the order of additions changes the rounding, so a GPU sum can differ from a CPU sum in the last few digits, and two GPU runs with atomics can differ from each other. Compare with a tolerance, never with `==`.

## Histograms: shared-memory atomics

Counting values into bins is a reduction with many totals. Give each block its own histogram in shared memory (fast atomics, little contention), then merge into the global one.

```cpp
// file: histogram.cu
#include <cstdio>

#define BINS 256

__global__ void histogram(const unsigned char* data, int n, unsigned int* hist) {
    __shared__ unsigned int local[BINS];
    for (int b = threadIdx.x; b < BINS; b += blockDim.x) local[b] = 0;
    __syncthreads();

    for (int i = blockIdx.x * blockDim.x + threadIdx.x; i < n; i += blockDim.x * gridDim.x)
        atomicAdd(&local[data[i]], 1u);                  // contention only inside this block
    __syncthreads();

    for (int b = threadIdx.x; b < BINS; b += blockDim.x)
        if (local[b]) atomicAdd(&hist[b], local[b]);     // one global add per bin per block
}

int main() {
    const int n = 1 << 24;
    unsigned char* data;
    unsigned int* hist;
    cudaMallocManaged(&data, n);
    cudaMallocManaged(&hist, BINS * sizeof(unsigned int));
    for (int i = 0; i < n; i++) data[i] = i % 7;          // values 0..6
    for (int b = 0; b < BINS; b++) hist[b] = 0;

    histogram<<<128, 256>>>(data, n, hist);
    cudaDeviceSynchronize();
    printf("bin 0: %u, bin 6: %u, bin 7: %u\n", hist[0], hist[6], hist[7]);
    cudaFree(data); cudaFree(hist);
    return 0;
}
```

```exercise
prompt: Make the update safe when many threads add to the same total.
lang: cpp
code: |
  ___(total, v[i]);
answers: [atomicAdd]
```

````challenge
id: cuda-tree-reduce
title: Simulate a block reduction
difficulty: medium
prompt: |
  Write `block_reduce(values)` that simulates a shared-memory tree reduction. The length of `values` is a power of two. Repeat: halve the stride, and every "thread" `tid < stride` adds `shared[tid + stride]` into `shared[tid]`. Return a tuple `(total, steps)`, where `steps` is how many halving steps ran.
starter: |
  def block_reduce(values):
      pass

  print(block_reduce([3, 1, 4, 1, 5, 9, 2, 6]))
tests: |
  assert block_reduce([3, 1, 4, 1, 5, 9, 2, 6]) == (31, 3), block_reduce([3, 1, 4, 1, 5, 9, 2, 6])
  assert block_reduce([1] * 256) == (256, 8)
  assert block_reduce([7]) == (7, 0)
  assert block_reduce(list(range(1024))) == (sum(range(1024)), 10)
````

```quiz
- q: "Why can total += x from many threads give a wrong answer?"
  options: ["Floats cannot be added on a GPU", "Read, add and write are separate steps, so concurrent updates overwrite each other", "Threads run too slowly", "The compiler removes it"]
  answer: 1
- q: "How many steps does a tree reduction of 1024 values take?"
  options: ["1024", "512", "10", "32"]
  answer: 2
- q: "What does __shfl_down_sync let a thread do?"
  options: ["Read a register value from another lane of the same warp", "Write to global memory faster", "Synchronise the whole grid", "Allocate shared memory"]
  answer: 0
- q: "Why give each block its own histogram in shared memory first?"
  options: ["Shared memory is bigger", "Atomics contend only inside the block, and the global histogram gets one add per bin per block", "Global atomics do not exist", "It avoids bounds checks"]
  answer: 1
```

# Streams, Concurrency and Timing {#streams}

So far everything has run in order: copy in, compute, copy out. The GPU has separate engines for copying and computing, so with **streams** they can work at the same time.

## Streams in one paragraph

A **stream** is a queue of GPU work that runs in order. Work in **different** streams may overlap. Everything you have launched so far went into the **default stream**. To overlap:

1. Allocate host memory as **pinned** (`cudaMallocHost`). Async copies need it; ordinary `malloc` memory is copied synchronously.
2. Split the data into chunks.
3. For each chunk, in its own stream: `cudaMemcpyAsync` in, launch the kernel, `cudaMemcpyAsync` out.

```python run title="Timeline: one stream vs a 4-chunk pipeline across 3 streams"
COPY_IN, KERNEL, COPY_OUT = 4.0, 3.0, 4.0      # ms for the whole array
CHUNKS = 4

serial = COPY_IN + KERNEL + COPY_OUT

# Pipelined: the copy-in engine, compute engine and copy-out engine each work on a different chunk.
ci, k, co = COPY_IN / CHUNKS, KERNEL / CHUNKS, COPY_OUT / CHUNKS
in_free = comp_free = out_free = 0.0
for c in range(CHUNKS):
    in_done = in_free + ci;                  in_free = in_done
    k_done = max(in_done, comp_free) + k;    comp_free = k_done
    out_done = max(k_done, out_free) + co;   out_free = out_done
    print(f"chunk {c}: in until {in_done:4.1f}  kernel until {k_done:4.1f}  out until {out_done:4.1f} ms")

print(f"\none stream: {serial:.1f} ms   pipelined: {out_free:.1f} ms   speed-up {serial / out_free:.2f}x")
```

```cpp
// file: streams.cu
#include <cstdio>

__global__ void scale(float* v, int n, float a) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    if (i < n) v[i] *= a;
}

int main() {
    const int n = 1 << 24, chunks = 4, chunk = n / chunks;
    const size_t bytes = n * sizeof(float), chunkBytes = chunk * sizeof(float);

    float *h, *d;
    cudaMallocHost(&h, bytes);                      // pinned host memory: required for async copies
    cudaMalloc(&d, bytes);
    for (int i = 0; i < n; i++) h[i] = 1.0f;

    cudaStream_t s[chunks];
    for (int c = 0; c < chunks; c++) cudaStreamCreate(&s[c]);

    cudaEvent_t start, stop;
    cudaEventCreate(&start); cudaEventCreate(&stop);
    cudaEventRecord(start);

    for (int c = 0; c < chunks; c++) {
        size_t off = (size_t)c * chunk;
        cudaMemcpyAsync(d + off, h + off, chunkBytes, cudaMemcpyHostToDevice, s[c]);
        scale<<<(chunk + 255) / 256, 256, 0, s[c]>>>(d + off, chunk, 2.0f);   // 4th launch argument: the stream
        cudaMemcpyAsync(h + off, d + off, chunkBytes, cudaMemcpyDeviceToHost, s[c]);
    }

    cudaEventRecord(stop);
    cudaEventSynchronize(stop);                     // wait for everything recorded before `stop`
    float ms = 0;
    cudaEventElapsedTime(&ms, start, stop);
    printf("pipelined copy + scale + copy: %.2f ms, h[0] = %.1f, h[n-1] = %.1f\n", ms, h[0], h[n - 1]);

    for (int c = 0; c < chunks; c++) cudaStreamDestroy(s[c]);
    cudaEventDestroy(start); cudaEventDestroy(stop);
    cudaFreeHost(h); cudaFree(d);
    return 0;
}
```

## Timing the right way: CUDA events

Because launches are asynchronous, a CPU stopwatch measures the *launch*, not the kernel. **Events** are timestamps recorded by the GPU itself, in stream order:

```cpp
cudaEvent_t start, stop;
cudaEventCreate(&start); cudaEventCreate(&stop);
cudaEventRecord(start);
myKernel<<<blocks, threads>>>(...);
cudaEventRecord(stop);
cudaEventSynchronize(stop);                 // block the CPU until `stop` has happened
float ms; cudaEventElapsedTime(&ms, start, stop);
```

> **Benchmarking checklist:** run the kernel once to **warm up** (the first launch pays one-off setup costs), time **many** repetitions and report the median, and convert to **GB/s or TFLOP/s** so you can compare against the hardware limit (next lesson).

## Synchronisation cheat sheet

| Call | Waits for |
|---|---|
| `cudaDeviceSynchronize()` | All work on the GPU |
| `cudaStreamSynchronize(s)` | All work in stream `s` |
| `cudaEventSynchronize(e)` | Everything recorded before event `e` |
| `cudaMemcpy` (not Async) | Itself, and earlier work in the default stream |
| `__syncthreads()` | Threads of one block, inside a kernel |

```quiz
- q: "What must host memory be for cudaMemcpyAsync to overlap with kernels?"
  options: ["Unified", "Pinned (page-locked), from cudaMallocHost", "Constant", "Shared"]
  answer: 1
- q: "Why is std::chrono around a kernel launch alone a bad timer?"
  options: ["It is too precise", "The launch returns immediately, so it times the launch, not the kernel", "Kernels cannot be timed", "It includes compile time"]
  answer: 1
- q: "Which argument of kernel<<<a, b, c, d>>> chooses the stream?"
  options: ["a", "b", "c", "d"]
  answer: 3
  explain: "Blocks, threads per block, dynamic shared memory bytes, stream."
```

# Performance: Occupancy, Roofline and Profiling {#performance}

Fast CUDA is a method, not a bag of tricks: **measure, find the limit, fix the biggest problem, measure again.**

## Is my kernel memory-bound or compute-bound? The roofline

Every kernel has an **arithmetic intensity**: floating-point operations per byte moved from global memory. Compare it with the GPU's balance point (peak FLOP/s ÷ peak bytes/s):

- Below the balance point: **memory-bound**. Only moving fewer bytes helps (coalescing, reuse, fusion, smaller types).
- Above it: **compute-bound**. Better instructions help (tensor cores, fewer operations).

```python run title="Roofline on a T4: where do common kernels sit?"
PEAK_TFLOPS = 8.1        # T4 FP32 peak
PEAK_GBPS = 320          # T4 memory bandwidth
balance = PEAK_TFLOPS * 1e12 / (PEAK_GBPS * 1e9)
print(f"balance point: {balance:.1f} FLOP per byte\n")

kernels = {
    # name: (flops per element/output, bytes moved per element/output)
    "vector add  c = a + b": (1, 12),
    "saxpy       y = a*x + y": (2, 12),
    "softmax row (read, write)": (5, 8),
    "matmul naive, N=4096": (2 * 4096, 2 * 4096 * 4),
    "matmul tiled 32, N=4096": (2 * 4096, 2 * 4096 * 4 / 32),
}
for name, (flops, bytes_) in kernels.items():
    ai = flops / bytes_
    attainable = min(PEAK_TFLOPS, ai * PEAK_GBPS / 1000)
    bound = "memory" if ai < balance else "compute"
    print(f"{name:<28} intensity {ai:7.2f}  -> at most {attainable:5.2f} TFLOP/s ({bound}-bound)")
```

> **Concept trick:** a vector add can never use more than about 0.3% of the T4's maths power. No clever instruction fixes that; only **fusing** it with neighbouring operations (doing several steps per memory trip) does. That is why AI compilers fuse kernels.

## Occupancy: enough warps to hide latency

**Occupancy** is the number of warps resident on an SM divided by the maximum it can hold. More resident warps means more chances to switch while others wait for memory. Each block takes registers, shared memory and a slot, and whichever runs out first limits occupancy.

```python run title="Occupancy calculator (Turing / T4 limits)"
LIMITS = dict(max_threads=1024, max_blocks=16, registers=65536, shared_bytes=64 * 1024, warp=32)

def occupancy(threads_per_block, regs_per_thread, shared_per_block):
    by_threads = LIMITS["max_threads"] // threads_per_block
    by_regs = LIMITS["registers"] // (regs_per_thread * threads_per_block)
    by_shared = LIMITS["shared_bytes"] // shared_per_block if shared_per_block else LIMITS["max_blocks"]
    blocks = min(by_threads, by_regs, by_shared, LIMITS["max_blocks"])
    warps = blocks * threads_per_block // LIMITS["warp"]
    limiter = min(("threads", by_threads), ("registers", by_regs), ("shared memory", by_shared), ("block slots", LIMITS["max_blocks"]), key=lambda kv: kv[1])[0]
    return blocks, warps / (LIMITS["max_threads"] // LIMITS["warp"]), limiter

cases = [
    ("256 threads, 32 regs, no shared", 256, 32, 0),
    ("256 threads, 64 regs, no shared", 256, 64, 0),
    ("256 threads, 128 regs", 256, 128, 0),
    ("256 threads, 32 regs, 24 KB shared", 256, 32, 24 * 1024),
    ("64 threads, 32 regs", 64, 32, 0),
    ("32 threads, 32 regs", 32, 32, 0),
]
for name, t, r, s in cases:
    blocks, occ, limiter = occupancy(t, r, s)
    print(f"{name:<36} {blocks:2d} blocks/SM, occupancy {occ:5.0%}  (limited by {limiter})")
```

High occupancy is a means, not the goal. Some of the fastest kernels deliberately run at 25–50% occupancy because each thread does more work in registers. Use it as a diagnosis: if a memory-bound kernel has low occupancy, more warps usually help.

The CUDA runtime can suggest a block size for you:

```cpp
// file: occupancy.cu
#include <cstdio>

__global__ void work(float* v, int n) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    if (i < n) v[i] = v[i] * 2.0f + 1.0f;
}

int main() {
    int minGrid = 0, block = 0;
    cudaOccupancyMaxPotentialBlockSize(&minGrid, &block, work, 0, 0);
    int blocksPerSM = 0;
    cudaOccupancyMaxActiveBlocksPerMultiprocessor(&blocksPerSM, work, block, 0);
    printf("suggested block size: %d, resident blocks per SM: %d\n", block, blocksPerSM);
    return 0;
}
```

## Profiling tools

| Tool | Question it answers | Command |
|---|---|---|
| **Nsight Systems** (`nsys`) | Where does the time go across the whole program? Copies, kernels, gaps, CPU | `nsys profile --stats=true ./app` |
| **Nsight Compute** (`ncu`) | Why is *this* kernel slow? Memory throughput, occupancy, stalls | `ncu --set full -k matmulTiled ./app` |
| **compute-sanitizer** | Is it even correct? Races, out-of-bounds | `compute-sanitizer --tool racecheck ./app` |
| PyTorch profiler | Which operations in my model are slow? | `torch.profiler.profile(...)` |

Read profiles top-down: first the **timeline** (is the GPU idle? are copies dominating?), then the **slowest kernel**, then its **limiter**.

## The optimisation checklist, in order

1. **Correctness first**, with a CPU reference and `compute-sanitizer`.
2. **Keep data on the GPU**; remove unnecessary copies.
3. **Coalesce** global memory accesses (structure of arrays, thread x along the last index).
4. **Reuse** data through shared memory or registers (tiling).
5. **Fuse** consecutive memory-bound kernels into one.
6. **Avoid divergence** and bank conflicts.
7. **Tune** block size and occupancy.
8. **Use the libraries** (cuBLAS, cuDNN, CUB, Thrust) before hand-writing something they already do brilliantly.

> **Hint: "speed of light".** Always compute the best possible time for your kernel from the roofline, for example bytes moved ÷ 320 GB/s. If you are at 80% of it, stop optimising. If you are at 5%, there is a big win somewhere.

```quiz
- q: "A kernel does 1 FLOP per 12 bytes moved. On a T4 it is..."
  options: ["Compute-bound", "Memory-bound", "Latency-free", "Impossible to measure"]
  answer: 1
- q: "Which change helps a memory-bound kernel most?"
  options: ["Using faster maths instructions", "Moving fewer bytes: coalescing, reuse, fusion or smaller data types", "More __syncthreads", "Longer kernel names"]
  answer: 1
- q: "A kernel uses 128 registers per thread with 256-thread blocks on a T4. What limits occupancy?"
  options: ["Threads", "Registers", "Shared memory", "Nothing"]
  answer: 1
- q: "Which tool shows a whole-program timeline of copies and kernels?"
  options: ["Nsight Systems", "Nsight Compute", "nvcc", "cuBLAS"]
  answer: 0
```

# CUDA from Python: Numba, CuPy, PyTorch and Triton {#python-gpu}

Most AI engineers reach the GPU from Python. Every tool below compiles to the same CUDA concepts you have learnt: threads, blocks, shared memory and streams.

| Tool | You write | Best for |
|---|---|---|
| **CuPy** | NumPy code, plus optional raw CUDA C++ kernels | Speeding up NumPy and SciPy code with almost no changes |
| **Numba** (`numba.cuda`) | Kernels in Python syntax, with `threadIdx`, shared memory and so on | Learning CUDA and custom kernels without leaving Python |
| **PyTorch** | Tensors on `"cuda"`; custom C++/CUDA extensions when needed | Deep learning |
| **Triton** | Block-level kernels in Python; the compiler handles threads | Fast fused kernels for AI (used inside PyTorch's compiler) |

## Numba: CUDA kernels in Python

The same vector add, now in Python. `cuda.grid(1)` is the `blockIdx.x * blockDim.x + threadIdx.x` formula:

```python
import numpy as np
from numba import cuda

@cuda.jit
def vector_add(a, b, out):
    i = cuda.grid(1)                  # global thread index
    if i < out.size:                  # bounds check, as in C++
        out[i] = a[i] + b[i]

n = 1_000_000
a = np.arange(n, dtype=np.float32)
b = 2 * a
d_a, d_b = cuda.to_device(a), cuda.to_device(b)      # explicit copies to the GPU
d_out = cuda.device_array_like(a)

threads = 256
blocks = (n + threads - 1) // threads
vector_add[blocks, threads](d_a, d_b, d_out)          # launch syntax: kernel[grid, block](args)
out = d_out.copy_to_host()
print(np.allclose(out, 3 * a), out[12345])
```

Shared memory and barriers look almost the same as in C++. This is the tiled matrix multiply from lesson 6:

```python
import numpy as np
from numba import cuda, float32

TILE = 16

@cuda.jit
def matmul_tiled(A, B, C):
    As = cuda.shared.array((TILE, TILE), dtype=float32)
    Bs = cuda.shared.array((TILE, TILE), dtype=float32)
    tx, ty = cuda.threadIdx.x, cuda.threadIdx.y
    row, col = cuda.grid(2)[1], cuda.grid(2)[0]       # grid(2) returns (x, y)
    n = A.shape[0]
    acc = float32(0.0)
    for t in range((n + TILE - 1) // TILE):
        a_col, b_row = t * TILE + tx, t * TILE + ty
        As[ty, tx] = A[row, a_col] if row < n and a_col < n else 0.0
        Bs[ty, tx] = B[b_row, col] if b_row < n and col < n else 0.0
        cuda.syncthreads()                            # load, sync...
        for k in range(TILE):
            acc += As[ty, k] * Bs[k, tx]
        cuda.syncthreads()                            # ...compute, sync
    if row < n and col < n:
        C[row, col] = acc

n = 100
A = np.random.rand(n, n).astype(np.float32)
B = np.random.rand(n, n).astype(np.float32)
C = np.zeros((n, n), dtype=np.float32)
blocks = ((n + TILE - 1) // TILE, (n + TILE - 1) // TILE)
matmul_tiled[blocks, (TILE, TILE)](A, B, C)           # NumPy arrays are copied automatically
print(np.allclose(C, A @ B, atol=1e-3))
```

> **Hint: no GPU? Use the simulator.** Set the environment variable `NUMBA_ENABLE_CUDASIM=1` before importing Numba and these kernels run on the CPU, one simulated thread at a time. It is slow, but perfect for learning and for debugging with `print()` inside kernels. Both examples above were checked this way.

## CuPy: NumPy on the GPU

```python
import cupy as cp

x = cp.random.rand(10_000_000, dtype=cp.float32)   # lives on the GPU
y = cp.sqrt(x) * 2 + 1                               # runs as GPU kernels
print(float(y.mean()))                               # float() copies one number back

# Your own CUDA C++ kernel, compiled at runtime
square = cp.RawKernel(r'''
extern "C" __global__ void square(const float* x, float* y, int n) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    if (i < n) y[i] = x[i] * x[i];
}''', 'square')
n = x.size
out = cp.empty_like(x)
square(((n + 255) // 256,), (256,), (x, out, cp.int32(n)))   # grid, block, arguments
print(bool(cp.allclose(out, x * x)))
```

## PyTorch: the GPU you already use

Everything you learnt applies directly:

```python
import torch

device = "cuda" if torch.cuda.is_available() else "cpu"
x = torch.randn(4096, 4096, device=device)          # created on the GPU: no copy
w = torch.randn(4096, 4096, device=device)

# Time GPU work with CUDA events, not time.time()
start, end = torch.cuda.Event(enable_timing=True), torch.cuda.Event(enable_timing=True)
y = x @ w                                            # warm-up
start.record()
for _ in range(10):
    y = x @ w
end.record()
torch.cuda.synchronize()                             # launches are asynchronous
ms = start.elapsed_time(end) / 10
print(f"{ms:.2f} ms per matmul, {2 * 4096 ** 3 / ms / 1e9:.1f} TFLOP/s")
```

Three habits that come straight from this course:

1. **Create tensors on the GPU** (`device="cuda"`) instead of making them on the CPU and calling `.to("cuda")` each step.
2. **Avoid hidden synchronisations** in loops: `.item()`, `.cpu()`, `print(tensor)` all wait for the GPU.
3. **Use pinned memory** for data loading: `DataLoader(..., pin_memory=True)` enables asynchronous copies.

## Triton: kernels by the block

In Triton you program **one block of data at a time** and the compiler decides the threads, coalescing and shared memory. A fused "add then ReLU" kernel:

```python
import torch
import triton
import triton.language as tl

@triton.jit
def add_relu_kernel(x_ptr, y_ptr, out_ptr, n, BLOCK: tl.constexpr):
    pid = tl.program_id(axis=0)                    # which block am I? (like blockIdx.x)
    offsets = pid * BLOCK + tl.arange(0, BLOCK)    # the BLOCK elements this program owns
    mask = offsets < n                             # the bounds check, for a whole block
    x = tl.load(x_ptr + offsets, mask=mask)
    y = tl.load(y_ptr + offsets, mask=mask)
    tl.store(out_ptr + offsets, tl.maximum(x + y, 0.0), mask=mask)   # one trip to memory, two operations

def add_relu(x, y):
    out = torch.empty_like(x)
    n = x.numel()
    grid = (triton.cdiv(n, 1024),)
    add_relu_kernel[grid](x, y, out, n, BLOCK=1024)
    return out
```

> **Concept trick: CUDA thinks in threads, Triton thinks in tiles.** In CUDA you write what *one thread* does. In Triton you write what *one block* does, on vectors. Same hardware, higher level.

```quiz
- q: "In Numba, what does cuda.grid(1) return?"
  options: ["The number of blocks", "blockIdx.x * blockDim.x + threadIdx.x", "The warp size", "The GPU name"]
  answer: 1
- q: "Which PyTorch call silently waits for the GPU to finish?"
  options: ["torch.randn(..., device='cuda')", "tensor.item()", "x @ w", "torch.empty_like(x)"]
  answer: 1
- q: "What does NUMBA_ENABLE_CUDASIM=1 do?"
  options: ["Speeds up kernels", "Runs Numba CUDA kernels on the CPU in a simulator", "Enables tensor cores", "Installs CUDA"]
  answer: 1
- q: "How does Triton differ from CUDA C++?"
  options: ["Triton runs on the CPU", "You write what one block of data does; the compiler handles threads and memory details", "Triton cannot use the GPU", "Triton has no bounds checks"]
  answer: 1
```

# GPUs for AI: Tensor Cores, Mixed Precision and Fused Kernels {#gpus-for-ai}

Now connect it all to the models you train and serve. Three ideas explain most of modern AI performance.

## 1. Tensor cores and lower precision

Since the Volta generation (2017), NVIDIA GPUs have **tensor cores**: units that multiply small matrix tiles (for example 16 × 16) in one step. They are much faster than ordinary cores, but only for matrix maths in lower precision.

| Format | Bits | Typical use | Notes |
|---|---|---|---|
| FP32 | 32 | Master weights, sensitive sums | The safe default |
| TF32 | 19 used | Matmuls on Ampere and newer | Automatic in many frameworks |
| FP16 | 16 | Training (with loss scaling), inference | Small range: can overflow |
| BF16 | 16 | Training on Ampere and newer | FP32's range, less precision; the AI favourite |
| FP8 / FP4 | 8 / 4 | Inference and training on the newest GPUs | Needs scaling factors |
| INT8 / INT4 | 8 / 4 | Quantised inference | See the Inference Engineering course |

```python run title="What precision costs: rounding error and range"
import numpy as np

for name, dtype in [("float32", np.float32), ("float16", np.float16)]:
    v = dtype(1.0) / dtype(3.0)
    print(f"{name}: 1/3 = {float(v):.10f}   max value {float(np.finfo(dtype).max):.3g}")

# Summing many small numbers in FP16 loses them: why sums are kept in FP32
values = np.full(10_000, 0.0001, dtype=np.float16)
fp16_sum = np.float16(0)
for v in values:
    fp16_sum = np.float16(fp16_sum + v)
print(f"\nsum of 10,000 x 0.0001  FP16 accumulator: {float(fp16_sum):.4f}   FP32 accumulator: {float(values.astype(np.float32).sum()):.4f}")
```

That last line is why **mixed precision** works the way it does: multiply in FP16 or BF16 on tensor cores, but **accumulate in FP32**. In PyTorch it is two lines:

```python
with torch.autocast(device_type="cuda", dtype=torch.bfloat16):
    loss = model(inputs).loss          # matmuls run in BF16 on tensor cores, sums stay in FP32
```

You can also use tensor cores directly from CUDA C++ through the WMMA API. One warp multiplies a 16 × 16 tile in FP16 and accumulates in FP32:

```cpp
// file: wmma_tile.cu
#include <cstdio>
#include <cuda_fp16.h>
#include <mma.h>
using namespace nvcuda;

// One warp computes C (16x16, float) = A (16x16, half) x B (16x16, half) on tensor cores.
__global__ void wmmaTile(const half* A, const half* B, float* C) {
    wmma::fragment<wmma::matrix_a, 16, 16, 16, half, wmma::row_major> a;
    wmma::fragment<wmma::matrix_b, 16, 16, 16, half, wmma::row_major> b;
    wmma::fragment<wmma::accumulator, 16, 16, 16, float> c;
    wmma::fill_fragment(c, 0.0f);
    wmma::load_matrix_sync(a, A, 16);
    wmma::load_matrix_sync(b, B, 16);
    wmma::mma_sync(c, a, b, c);                      // the tensor-core multiply-accumulate
    wmma::store_matrix_sync(C, c, 16, wmma::mem_row_major);
}

int main() {
    half *A, *B; float* C;
    cudaMallocManaged(&A, 256 * sizeof(half));
    cudaMallocManaged(&B, 256 * sizeof(half));
    cudaMallocManaged(&C, 256 * sizeof(float));
    for (int i = 0; i < 256; i++) { A[i] = __float2half(1.0f); B[i] = __float2half(0.5f); }
    wmmaTile<<<1, 32>>>(A, B, C);                    // exactly one warp
    cudaDeviceSynchronize();
    printf("C[0] = %.1f (expected 8.0)\n", C[0]);
    cudaFree(A); cudaFree(B); cudaFree(C);
    return 0;
}
```

In practice cuBLAS and cuDNN do this for you, with far more tuning. The point of the example is to see that tensor cores work **per warp, per tile**: everything you learnt about warps and tiling is exactly how they are fed.

## 2. Fusion: fewer trips to memory

Most of a transformer's operations other than matmuls (adding bias, activation functions, layer norm, softmax, dropout) are **memory-bound**. Run them as separate kernels and each one reads and writes the whole tensor. Fuse them and the data makes **one** round trip.

```python run title="Bytes moved: separate kernels vs one fused kernel"
elements = 4096 * 4096            # one activation tensor
bytes_per = 2                     # BF16

ops = ["add bias", "GELU", "dropout", "residual add"]
separate = 0
for op in ops:
    reads = 2 if op in ("add bias", "residual add") else 1   # two inputs for the adds
    separate += (reads + 1) * elements * bytes_per            # every kernel reads inputs and writes output
fused = (3 + 1) * elements * bytes_per                        # x, bias, residual in; one result out

print(f"separate kernels: {separate / 1e6:7.1f} MB moved")
print(f"one fused kernel: {fused / 1e6:7.1f} MB moved  -> {separate / fused:.1f}x less traffic")
print(f"at 320 GB/s: {separate / 320e9 * 1e3:.2f} ms vs {fused / 320e9 * 1e3:.2f} ms")
```

`torch.compile(model)` does this automatically by generating Triton kernels. Knowing *why* it helps tells you which models will benefit: those with many small element-wise operations between matmuls.

## 3. FlashAttention: tiling plus an online softmax

Standard attention computes an N × N score matrix, writes it to memory, applies softmax, and reads it back. For a 32,000-token context that matrix has a billion entries per head. **FlashAttention** never stores it. It processes keys and values in **tiles** that fit in shared memory, which is lesson 6's idea, and computes softmax **online**, keeping a running maximum and running sum and rescaling as each new tile arrives.

The online softmax is the clever part, and you can verify it yourself:

```python run title="Online softmax: process scores in tiles, get the exact same answer"
import numpy as np

rng = np.random.default_rng(1)
scores = rng.standard_normal(1000) * 5          # one query's attention scores over 1,000 keys
values = rng.standard_normal((1000, 4))         # each key's value vector

# The normal way: needs every score at once
w = np.exp(scores - scores.max())
reference = (w / w.sum()) @ values

# The FlashAttention way: one tile of 128 keys at a time, keeping only 3 running quantities
running_max, running_sum, acc = -np.inf, 0.0, np.zeros(4)
for start in range(0, 1000, 128):
    s, v = scores[start:start + 128], values[start:start + 128]
    new_max = max(running_max, s.max())
    rescale = np.exp(running_max - new_max)      # earlier tiles were scaled by an older maximum
    p = np.exp(s - new_max)
    running_sum = running_sum * rescale + p.sum()
    acc = acc * rescale + p @ v
    running_max = new_max
online = acc / running_sum

print("max difference from the full softmax:", float(np.abs(online - reference).max()))
print("memory for scores: full", scores.size, "numbers vs online", 128, "per tile")
```

The result matches to rounding error, yet only one tile of scores ever exists at a time. That is how long-context models fit in GPU memory, and it is built entirely from ideas in this course: tiling, shared memory, reductions (max and sum) and fusion.

## Where the time goes in an LLM

| Phase | Dominant work | Bound by | What helps |
|---|---|---|---|
| Training | Big matmuls | Compute (tensor cores) | BF16/FP8, large batches, fused kernels |
| Inference, prefill | Big matmuls over the prompt | Compute | Same as training |
| Inference, decode | Reading all weights for each new token | Memory bandwidth | Batching, quantisation, KV cache (see Inference Engineering) |

```quiz
- q: "Why does mixed precision accumulate sums in FP32?"
  options: ["FP32 is faster", "Small values added to a large FP16 sum get rounded away", "Tensor cores require it", "To save memory"]
  answer: 1
- q: "Why does fusing element-wise operations speed up a model?"
  options: ["It uses more threads", "They are memory-bound, and fusion moves the data once instead of once per operation", "It enables FP64", "It removes the need for matmuls"]
  answer: 1
- q: "What does FlashAttention avoid storing?"
  options: ["The weights", "The full N x N attention score matrix", "The KV cache", "The output"]
  answer: 1
- q: "LLM decoding (one token at a time) is usually limited by..."
  options: ["Tensor core FLOPs", "Memory bandwidth for reading the weights", "The CPU", "Disk speed"]
  answer: 1
```

# Capstone: Optimise a Softmax Kernel {#capstone}

Time to use everything. Softmax over the rows of a matrix appears in every attention layer. Each row needs a **max** (for numerical stability), a **sum of exponentials** and a **normalisation**: two reductions and an element-wise pass.

## Version 1: one thread per row (correct, slow)

```cpp
// file: softmax_naive.cu
#include <cstdio>
#include <cmath>

__global__ void softmaxRowPerThread(const float* x, float* y, int rows, int cols) {
    int r = blockIdx.x * blockDim.x + threadIdx.x;
    if (r >= rows) return;
    const float* in = x + (size_t)r * cols;
    float* out = y + (size_t)r * cols;
    float m = -INFINITY;
    for (int c = 0; c < cols; c++) m = fmaxf(m, in[c]);
    float s = 0.0f;
    for (int c = 0; c < cols; c++) s += expf(in[c] - m);
    for (int c = 0; c < cols; c++) out[c] = expf(in[c] - m) / s;
}

int main() {
    const int rows = 4096, cols = 1024;
    float *x, *y;
    cudaMallocManaged(&x, (size_t)rows * cols * sizeof(float));
    cudaMallocManaged(&y, (size_t)rows * cols * sizeof(float));
    for (size_t i = 0; i < (size_t)rows * cols; i++) x[i] = (float)(i % 7);
    softmaxRowPerThread<<<(rows + 127) / 128, 128>>>(x, y, rows, cols);
    cudaDeviceSynchronize();
    float rowSum = 0; for (int c = 0; c < cols; c++) rowSum += y[c];
    printf("row 0 sums to %.4f\n", rowSum);
    cudaFree(x); cudaFree(y);
    return 0;
}
```

Problems: neighbouring threads read **different rows** (uncoalesced), each thread walks 1,024 elements three times, and only 4,096 threads exist.

## Version 2: one block per row (coalesced, parallel reductions)

```cpp
// file: softmax_block.cu
#include <cstdio>
#include <cmath>

__inline__ __device__ float warpMax(float v) {
    for (int o = 16; o > 0; o >>= 1) v = fmaxf(v, __shfl_down_sync(0xffffffff, v, o));
    return v;
}
__inline__ __device__ float warpSum(float v) {
    for (int o = 16; o > 0; o >>= 1) v += __shfl_down_sync(0xffffffff, v, o);
    return v;
}

// Reduce one value per thread to a block-wide result, then share it with every thread.
template <bool IsMax>
__device__ float blockReduce(float v) {
    __shared__ float partial[32];
    __shared__ float result;
    int lane = threadIdx.x % 32, warp = threadIdx.x / 32;
    v = IsMax ? warpMax(v) : warpSum(v);
    if (lane == 0) partial[warp] = v;
    __syncthreads();
    if (warp == 0) {
        v = (lane < blockDim.x / 32) ? partial[lane] : (IsMax ? -INFINITY : 0.0f);
        v = IsMax ? warpMax(v) : warpSum(v);
        if (lane == 0) result = v;
    }
    __syncthreads();
    return result;
}

__global__ void softmaxBlockPerRow(const float* x, float* y, int cols) {
    const float* in = x + (size_t)blockIdx.x * cols;       // block r owns row r
    float* out = y + (size_t)blockIdx.x * cols;

    float m = -INFINITY;
    for (int c = threadIdx.x; c < cols; c += blockDim.x) m = fmaxf(m, in[c]);   // coalesced strided loop
    m = blockReduce<true>(m);

    float s = 0.0f;
    for (int c = threadIdx.x; c < cols; c += blockDim.x) s += expf(in[c] - m);
    s = blockReduce<false>(s);

    for (int c = threadIdx.x; c < cols; c += blockDim.x) out[c] = expf(in[c] - m) / s;
}

int main() {
    const int rows = 4096, cols = 1024;
    float *x, *y;
    cudaMallocManaged(&x, (size_t)rows * cols * sizeof(float));
    cudaMallocManaged(&y, (size_t)rows * cols * sizeof(float));
    for (size_t i = 0; i < (size_t)rows * cols; i++) x[i] = (float)(i % 7);

    cudaEvent_t a, b; cudaEventCreate(&a); cudaEventCreate(&b);
    softmaxBlockPerRow<<<rows, 256>>>(x, y, cols);        // warm-up
    cudaEventRecord(a);
    for (int k = 0; k < 20; k++) softmaxBlockPerRow<<<rows, 256>>>(x, y, cols);
    cudaEventRecord(b); cudaEventSynchronize(b);
    float ms; cudaEventElapsedTime(&ms, a, b); ms /= 20;

    double bytes = 2.0 * rows * cols * sizeof(float);    // read x once, write y once (ideal)
    float rowSum = 0; for (int c = 0; c < cols; c++) rowSum += y[c];
    printf("row 0 sums to %.4f, %.3f ms, effective %.0f GB/s\n", rowSum, ms, bytes / ms / 1e6);
    cudaFree(x); cudaFree(y);
    return 0;
}
```

## Your tasks

1. Run both versions in the Colab notebook and record the time of each. Compute the **effective bandwidth** of version 2 and compare it with the T4's 320 GB/s.
2. Version 2 reads each row **three** times. Use the **online softmax** trick from the previous lesson to compute the max and sum in **one** pass, then write the output in a second pass. Measure again.
3. Try block sizes of 128, 256 and 512. Which is fastest, and why might that depend on `cols`?
4. Check correctness against a CPU softmax for random inputs, with a tolerance of `1e-5`.
5. Write three sentences: which version you would ship, what limits it now (memory or compute), and what the roofline says the best possible time is.

````challenge
id: cuda-online-softmax
title: Online max and sum in one pass
difficulty: hard
prompt: |
  Write `online_stats(scores, tile)` that walks `scores` (a list of floats) in tiles of `tile` elements and keeps only a running maximum `m` and a running sum `s` of `exp(x - m)`, rescaling `s` whenever the maximum grows. Return `(m, s)`.

  The result must match the two-pass answer: `m = max(scores)` and `s = sum(exp(x - m) for x in scores)`, within `1e-9`.
starter: |
  import math

  def online_stats(scores, tile):
      pass

  print(online_stats([1.0, 3.0, 2.0, 5.0, 4.0], 2))
tests: |
  import math, random
  def two_pass(xs):
      m = max(xs)
      return m, sum(math.exp(x - m) for x in xs)
  for xs, t in [([1.0, 3.0, 2.0, 5.0, 4.0], 2), ([10.0] * 7, 3), ([-5.0, 100.0, 3.0], 1)]:
      got, want = online_stats(xs, t), two_pass(xs)
      assert abs(got[0] - want[0]) < 1e-9 and abs(got[1] - want[1]) < 1e-9, (xs, t, got, want)
  random.seed(3)
  xs = [random.uniform(-20, 20) for _ in range(1000)]
  got, want = online_stats(xs, 64), two_pass(xs)
  assert abs(got[1] - want[1]) < 1e-9 * want[1], (got, want)
````

## Where to go next

- **Inference Engineering:** how these kernels become fast LLM serving (batching, KV cache, quantisation).
- **Deep Learning from Scratch** and **Transformers & Tiny LLMs:** the models whose maths you now know how to run fast.
- NVIDIA's free *CUDA C++ Programming Guide* and *Best Practices Guide* are the official references; the Triton tutorials are the best next step for AI kernels.

```exam
- q: "What does blockIdx.x * blockDim.x + threadIdx.x compute?"
  options: ["The number of blocks", "The thread's global index", "The warp number", "The SM number"]
  answer: 1
- q: "How many threads execute together in a warp?"
  options: ["16", "32", "64", "1024"]
  answer: 1
- q: "What is the maximum number of threads in one block?"
  options: ["256", "512", "1024", "4096"]
  answer: 2
- q: "Kernel launches are..."
  options: ["Synchronous: the CPU waits", "Asynchronous: the CPU continues immediately", "Run on the CPU", "Only allowed once per program"]
  answer: 1
- q: "Which call reports errors that happen while a kernel runs?"
  options: ["cudaMalloc", "cudaDeviceSynchronize", "cudaGetDeviceProperties", "nvcc"]
  answer: 1
- q: "Consecutive threads reading consecutive floats is called..."
  options: ["Divergence", "Coalescing", "Occupancy", "Tiling"]
  answer: 1
- q: "Which memory is shared by threads of one block and much faster than global memory?"
  options: ["Shared memory", "Host memory", "Unified memory", "Disk"]
  answer: 0
- q: "Tiling a matrix multiply with tile size T reduces global reads by roughly..."
  options: ["T times", "2 times", "T squared times", "Not at all"]
  answer: 0
- q: "What is the risk of __syncthreads() inside a branch only some threads take?"
  options: ["It runs twice", "A deadlock or undefined behaviour", "Slightly lower speed", "Nothing"]
  answer: 1
- q: "Padding a shared array from [32][32] to [32][33] avoids..."
  options: ["Bank conflicts", "Race conditions", "Warp divergence", "Memory leaks"]
  answer: 0
- q: "What makes atomicAdd correct when many threads update one value?"
  options: ["It is faster", "Read, add and write happen as one indivisible step", "It uses shared memory", "It runs on the CPU"]
  answer: 1
- q: "__shfl_down_sync exchanges values between..."
  options: ["Blocks", "Lanes of the same warp", "GPUs", "The CPU and GPU"]
  answer: 1
- q: "Async copies that overlap with kernels need host memory that is..."
  options: ["Pinned", "Unified", "Constant", "Shared"]
  answer: 0
- q: "A kernel with low arithmetic intensity is..."
  options: ["Compute-bound", "Memory-bound", "Always fast", "Using tensor cores"]
  answer: 1
- q: "Which tool shows why one kernel is slow (memory throughput, stalls, occupancy)?"
  options: ["Nsight Compute", "nvidia-smi", "cudaMemcpy", "pip"]
  answer: 0
- q: "Mixed-precision training multiplies in BF16 or FP16 and accumulates in..."
  options: ["INT8", "FP32", "FP8", "FP4"]
  answer: 1
- q: "Why does fusing element-wise operations help?"
  options: ["Fewer trips to memory for memory-bound work", "More threads", "Higher clock speed", "Less code"]
  answer: 0
- q: "FlashAttention's online softmax keeps which running values per row?"
  options: ["The whole score matrix", "A running maximum and a running sum", "Only the minimum", "The gradients"]
  answer: 1
- q: "In Triton, a program instance is responsible for..."
  options: ["One thread", "A block of data", "The whole tensor", "One warp only"]
  answer: 1
- q: "Which PyTorch habit avoids hidden GPU synchronisation in a training loop?"
  options: ["Calling .item() every step", "Printing tensors every step", "Keeping values on the GPU and logging only occasionally", "Moving tensors to the CPU each step"]
  answer: 2
```
