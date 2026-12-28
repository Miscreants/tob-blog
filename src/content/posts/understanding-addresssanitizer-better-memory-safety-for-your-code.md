---
title: "Understanding AddressSanitizer: Better memory safety for your code"
description: "This post will guide you through using AddressSanitizer (ASan), a compiler plugin that helps developers detect memory issues in code that can lead to remote code execution attacks (such as WannaCry or this WebP implementation bug)."
type: post
location: fuzzing-testing/fuzzing
alsoIn: [compilers, vulnerabilities/mitigations, secure-engineering/appsec]
authors: ["Dominik Czarnota", "Dominik Klemba"]
date: 2024-05-16
image: ../../assets/og/understanding-addresssanitizer-better-memory-safety-for-your-code.jpg
featured: false
---

This post will guide you through using [AddressSanitizer (ASan)](https://github.com/google/sanitizers/wiki/AddressSanitizer), a compiler plugin that helps developers detect [memory issues](https://media.defense.gov/2022/Nov/10/2003112742/-1/-1/0/CSI_SOFTWARE_MEMORY_SAFETY.PDF) in code that can lead to remote code execution attacks (such as [WannaCry](https://en.wikipedia.org/wiki/WannaCry_ransomware_attack) or [this WebP implementation bug](https://www.theregister.com/2023/09/12/chrome_browser_webp_exploit/)). ASan inserts checks around memory accesses during compile time, and crashes the program upon detecting improper memory access. It is widely used during fuzzing due to its ability to detect bugs missed by unit testing and its [better performance compared to other similar tools](https://developers.redhat.com/blog/2021/05/05/memory-error-checking-in-c-and-c-comparing-sanitizers-and-valgrind).

ASan was designed for C and C++, but it can also be used with [Objective-C](https://developer.apple.com/documentation/xcode/diagnosing-memory-thread-and-crash-issues-early), [Rust](https://doc.rust-lang.org/beta/unstable-book/compiler-flags/sanitizer.html), [Go](https://tip.golang.org/doc/go1.18#go-build-asan), and [Swift](https://developer.apple.com/documentation/xcode/diagnosing-memory-thread-and-crash-issues-early). This post will focus on C++ and demonstrate how to use ASan, explain its error outputs, explore implementation fundamentals, and discuss ASan’s limitations and common mistakes, which will help you grasp previously undetected bugs.

Finally, we share a concrete example of a real bug we encountered during an audit that was missed by ASan and can be detected with our changes. This case motivated us to research ASan bug detection capabilities and contribute dozens of upstreamed commits to the [LLVM](https://llvm.org/) project. These commits resulted in the following changes:

-   Extended container sanitization ASan API in LLVM16 by [adding support for unaligned memory buffers](https://github.com/llvm/llvm-project/commit/dd1b7b797a116eed588fd752fbe61d34deeb24e4) and [adding a function for double-ended contiguous containers](https://github.com/llvm/llvm-project/commit/1c5ad6d2c01294a0decde43a88e9c27d7437d157). Thanks to that, since LLVM17, [`std::vector` annotations work with all allocators by default](https://github.com/llvm/llvm-project/commit/c08d4ad25cf3f335e9b2e7b1b149eb1b486868f1).
-   Added [`std::deque` annotations](https://github.com/llvm/llvm-project/commit/10ec9276d40024c23a481e6671dad1521151dd85) in LLVM17. For details, check the [libc++ 17 release notes](https://releases.llvm.org/17.0.1/projects/libcxx/docs/ReleaseNotes/17.html).
-   Added annotations for the [long string case of `std::string`](https://github.com/llvm/llvm-project/pull/72677) in LLVM18 (with all [allocators by default](https://github.com/llvm/llvm-project/pull/75845)). Check the [libc++18 release notes](https://libcxx.llvm.org/ReleaseNotes/18.html) for more details.
-   We have recently upstreamed [short string annotations](https://github.com/llvm/llvm-project/pull/79536) (read about “[short string optimization](https://stackoverflow.com/questions/21694302/what-are-the-mechanics-of-short-string-optimization-in-libc)”), and there is a high probability that they will be included in libc++19, assuming no new concerns or issues arise. Keep an eye on the [libc++19 release notes](https://libcxx.llvm.org/ReleaseNotes/19.html).

## Getting started with ASan

ASan can be enabled in LLVM’s Clang and GNU GCC compilers by using the `-fsanitize=address` compiler and linker flag. The Microsoft Visual C++ (MSVC) compiler supports it via the [`/fsanitize=address` option](https://learn.microsoft.com/en-us/cpp/build/reference/fsanitize?view=msvc-170). Under the hood, the program’s memory accesses will be instrumented with ASan checks and the program will be linked with ASan runtime libraries. As a result, when a memory error is detected, the program will stop and provide information that may help in diagnosing the cause of memory corruption.

AddressSanitizer’s approach differs from other tools like [Valgrind](https://valgrind.org/), which may be used without rebuilding a program from its source, but has [bigger performance overhead (20x vs 2x) and may detect fewer bugs](https://github.com/google/sanitizers/wiki/AddressSanitizerComparisonOfMemoryTools).

## Simple example: detecting out-of-bounds memory access

Let’s see ASan in practice on a simple buggy C++ program that reads data from an array out of its bounds. Figure 1 shows the code of such a program, and figure 2 shows its compilation, linking, and output when running it, including the error detected by ASan. Note that the program was compiled with debugging symbols and no optimizations ([`-g3` and `-O0` flags](https://gcc.gnu.org/onlinedocs/gcc/Debugging-Options.html)) to make the ASan output more readable.

```cpp
  1    #include <iostream>
  2
  3    void out_of_bounds(char const *buf) {
  4       for (int i = 0; i <= 4; ++i)
  5          std::cout << "buf[" << i << "] = " << buf[i] << std::endl;
  6    }
  7
  8    int main() {
  9       char *buf = new char[4]{"Hey"};
 10       out_of_bounds(buf);
 11    }
```

*Figure 1: [Example program](https://godbolt.org/#g:!\(\(g:!\(\(g:!\(\(h:codeEditor,i:\(filename:) that has an out-of-bounds bug on the stack since it reads the fifth item from the buf array while it has only 4 elements (example.cpp)*

```text marks
<strong>$ clang++ -fsanitize=address -O0 -g3 ./example.cpp
$ ./a.out</strong>
buf[<span class="tint-blue">0</span>] = H
buf[<span class="tint-blue">1</span>] = e
buf[<span class="tint-blue">2</span>] = y
buf[<span class="tint-blue">3</span>] =
Program stderr
<span class="tint-red">=================================================================
==1==ERROR: AddressSanitizer: heap-buffer-overflow on address 0x502000000014 at pc
0x5591ad37f523 bp 0x7ffe6acc8e70 sp 0x7ffe6acc8e68
<span class="tint-purple">READ <span class="tint-blue">of size 1 at 0x502000000014</span> thread T0</span></span>
    #0 0x5591ad37f522 in out_of_bounds(char const*) /app/example.cpp:5:45
    #1 0x5591ad37f59a in main /app/example.cpp:10:4
    #2 0x7f8882a29d8f  (/lib/x86_64-linux-gnu/libc.so.6+0x29d8f) (BuildId:
c289da5071a3399de893d2af81d6a30c62646e1e)
    #3 0x7f8882a29e3f in __libc_start_main
(/lib/x86_64-linux-gnu/libc.so.6+0x29e3f) (BuildId:
c289da5071a3399de893d2af81d6a30c62646e1e)
    #4 0x5591ad2a4324 in _start (/app/output.s+0x2c324)
```

*Figure 2: Running the program from figure 1 with ASan*

When ASan detects a bug, it prints out a best guess of the error type that has occurred, a [backtrace](https://www.gnu.org/software/libc/manual/html_node/Backtraces.html) where it happened in the code, and other location information (e.g., where the related memory was allocated or freed).

```text marks
<span class="tint-green">0x502000000014 is located 0 bytes after 4-byte region [0x502000000010,0x502000000014)</span>
<span class="tint-purple">allocated by thread T0</span> here:
    #0 0x555e42ab02bd in operator new[](unsigned long)
/root/llvm-project/compiler-rt/lib/asan/asan_new_delete.cpp:98:3
    #1 0x555e42ab2571 in main /app/example.cpp:9:16
    #2 0x7fd18d029d8f  (/lib/x86_64-linux-gnu/libc.so.6+0x29d8f) (BuildId:
c289da5071a3399de893d2af81d6a30c62646e1e)
```

*Figure 3: Part of an ASan error message with location in code where related memory was allocated*

In this example, ASan detected a heap-buffer overflow (an out-of-bounds read) in the fifth line of the `example.cpp` file. The problem was that we read the memory of the buf variable out of bounds through the `buf[i]` code when the loop counter variable (`i`) had a value of 4.

It is also worth noting that ASan can detect many different types of errors like [stack-buffer-overflows](https://godbolt.org/#g:!\(\(g:!\(\(g:!\(\(h:codeEditor,i:\(filename:'1',fontScale:14,fontUsePx:'0',j:1,lang:c%2B%2B,selection:\(endColumn:9,endLineNumber:9,positionColumn:9,positionLineNumber:9,selectionStartColumn:9,selectionStartLineNumber:9,startColumn:9,startLineNumber:9\),source:'%23include+%3Ciostream%3E%0A%0Avoid+out_of_bounds\(char+const+*buf\)+%7B%0A+++for+\(int+i+%3D+0%3B+i+%3C%3D+4%3B+%2B%2Bi\)%0A++++++std::cout+%3C%3C+%22buf%5B%22+%3C%3C+i+%3C%3C+%22%5D+%3D+%22+%3C%3C+buf%5Bi%5D+%3C%3Cstd::endl%3B%0A%7D%0A%0Aint+main\(\)+%7B%0A+++char+buf%5B4%5D%7B%22Hey%22%7D%3B%0A+++out_of_bounds\(buf\)%3B%0A%7D%0A'\),l:'5',n:'0',o:'C%2B%2B+source+%231',t:'0'\)\),k:50,l:'4',m:100,n:'0',o:'',s:0,t:'0'\),\(g:!\(\(h:executor,i:\(argsPanelShown:'1',compilationPanelShown:'0',compiler:clang1701,compilerName:'',compilerOutShown:'0',execArgs:'',execStdin:'',fontScale:14,fontUsePx:'0',j:1,lang:c%2B%2B,libs:!\(\),options:'-fsanitize%3Daddress+-O0+-g3',overrides:!\(\),runtimeTools:!\(\),source:1,stdinPanelShown:'1',wrap:'1'\),l:'5',n:'0',o:'Executor+x86-64+clang+17.0.1+\(C%2B%2B,+Editor+%231\)',t:'0'\)\),header:\(\),k:50,l:'4',n:'0',o:'',s:0,t:'0'\)\),l:'2',n:'0',o:'',t:'0'\)\),version:4), [heap-use-after-free](https://godbolt.org/#g:!\(\(g:!\(\(g:!\(\(h:codeEditor,i:\(filename:'1',fontScale:14,fontUsePx:'0',j:1,lang:c%2B%2B,selection:\(endColumn:21,endLineNumber:13,positionColumn:21,positionLineNumber:13,selectionStartColumn:21,selectionStartLineNumber:13,startColumn:21,startLineNumber:13\),source:'char*+__attribute__+\(\(noinline\)\)+allocate_buffer\(int+const+n\)+%7B%0A++++return+new+char%5Bn%5D%3B%0A%7D%0A%0Avoid+__attribute__+\(\(noinline\)\)+free_buffer\(char+*ptr\)+%7B%0A++++delete%5B%5D+ptr%3B%0A%7D%0Aint+main\(\)+%7B%0A++++int+n+%3D+123%3B%0A++++char+*buffer+%3D+allocate_buffer\(n\)%3B%0A++++free_buffer\(buffer\)%3B%0A++++//+UAF:%0A++++buffer%5B10%5D+%2B%3D+1%3B%0A%7D%0A'\),l:'5',n:'0',o:'C%2B%2B+source+%231',t:'0'\)\),k:33.333333333333336,l:'4',n:'0',o:'',s:0,t:'0'\),\(g:!\(\(h:compiler,i:\(compiler:g122,deviceViewOpen:'1',filters:\(b:'0',binary:'1',binaryObject:'1',commentOnly:'0',debugCalls:'1',demangle:'0',directives:'0',execute:'0',intel:'0',libraryCode:'0',trim:'1'\),flagsViewOpen:'1',fontScale:14,fontUsePx:'0',j:1,lang:c%2B%2B,libs:!\(\),options:'-std%3Dc%2B%2B20+-O0+-fsanitize%3Daddress+-g3',overrides:!\(\),selection:\(endColumn:1,endLineNumber:1,positionColumn:1,positionLineNumber:1,selectionStartColumn:1,selectionStartLineNumber:1,startColumn:1,startLineNumber:1\),source:1\),l:'5',n:'0',o:'+x86-64+gcc+12.2+\(Editor+%231\)',t:'0'\)\),k:33.333333333333336,l:'4',n:'0',o:'',s:0,t:'0'\),\(g:!\(\(h:output,i:\(compilerName:'x86-64+clang+16.0.0',editorid:1,fontScale:14,fontUsePx:'0',j:1,wrap:'1'\),l:'5',n:'0',o:'Output+of+x86-64+gcc+12.2+\(Compiler+%231\)',t:'0'\)\),k:33.33333333333333,l:'4',n:'0',o:'',s:0,t:'0'\)\),l:'2',n:'0',o:'',t:'0'\)\),version:4), [double-free](https://godbolt.org/#g:!\(\(g:!\(\(g:!\(\(h:codeEditor,i:\(filename:'1',fontScale:14,fontUsePx:'0',j:1,lang:c%2B%2B,selection:\(endColumn:25,endLineNumber:13,positionColumn:25,positionLineNumber:13,selectionStartColumn:25,selectionStartLineNumber:13,startColumn:25,startLineNumber:13\),source:'char*+__attribute__+\(\(noinline\)\)+allocate_buffer\(int+const+n\)+%7B%0A++++return+new+char%5Bn%5D%3B%0A%7D%0A%0Avoid+__attribute__+\(\(noinline\)\)+free_buffer\(char+*ptr\)+%7B%0A++++delete%5B%5D+ptr%3B%0A%7D%0Aint+main\(\)+%7B%0A++++int+n+%3D+123%3B%0A++++char+*buffer+%3D+allocate_buffer\(n\)%3B%0A++++free_buffer\(buffer\)%3B%0A++++//+Double+free:%0A++++free_buffer\(buffer\)%3B%0A%7D%0A'\),l:'5',n:'0',o:'C%2B%2B+source+%231',t:'0'\)\),k:33.333333333333336,l:'4',n:'0',o:'',s:0,t:'0'\),\(g:!\(\(h:compiler,i:\(compiler:g122,deviceViewOpen:'1',filters:\(b:'0',binary:'1',binaryObject:'1',commentOnly:'0',debugCalls:'1',demangle:'0',directives:'0',execute:'0',intel:'0',libraryCode:'0',trim:'1'\),flagsViewOpen:'1',fontScale:14,fontUsePx:'0',j:1,lang:c%2B%2B,libs:!\(\),options:'-std%3Dc%2B%2B20+-O0+-fsanitize%3Daddress+-g3',overrides:!\(\),selection:\(endColumn:1,endLineNumber:1,positionColumn:1,positionLineNumber:1,selectionStartColumn:1,selectionStartLineNumber:1,startColumn:1,startLineNumber:1\),source:1\),l:'5',n:'0',o:'+x86-64+gcc+12.2+\(Editor+%231\)',t:'0'\)\),k:33.333333333333336,l:'4',n:'0',o:'',s:0,t:'0'\),\(g:!\(\(h:output,i:\(compilerName:'x86-64+clang+16.0.0',editorid:1,fontScale:14,fontUsePx:'0',j:1,wrap:'1'\),l:'5',n:'0',o:'Output+of+x86-64+gcc+12.2+\(Compiler+%231\)',t:'0'\)\),k:33.33333333333333,l:'4',n:'0',o:'',s:0,t:'0'\)\),l:'2',n:'0',o:'',t:'0'\)\),version:4), [alloc-dealloc-mismatch](https://godbolt.org/#g:!\(\(g:!\(\(g:!\(\(h:codeEditor,i:\(filename:'1',fontScale:14,fontUsePx:'0',j:1,lang:c%2B%2B,selection:\(endColumn:2,endLineNumber:11,positionColumn:2,positionLineNumber:11,selectionStartColumn:2,selectionStartLineNumber:11,startColumn:2,startLineNumber:11\),source:'%23include+%3Ciostream%3E%0A%0Aint+main\(\)+%7B%0A++int*+ptr+%3D+new+int%5B10%5D%3B+//+Allocate+memory+for+an+array+of+10+integers%0A%0A++//+Incorrect+deallocation:+using+delete+for+an+array+allocated+with+new%5B%5D%0A++delete+ptr%3B++//+This+should+be+delete%5B%5D+ptr%3B%0A%0A++std::cout+%3C%3C+%22This+line+will+not+be+reached+due+to+potential+crash+\(undefined+behavior\)%22+%3C%3C+std::endl%3B%0A++return+0%3B%0A%7D'\),l:'5',n:'0',o:'C%2B%2B+source+%231',t:'0'\)\),k:33.333333333333336,l:'4',n:'0',o:'',s:0,t:'0'\),\(g:!\(\(h:compiler,i:\(compiler:g122,filters:\(b:'0',binary:'1',binaryObject:'1',commentOnly:'0',debugCalls:'1',demangle:'0',directives:'0',execute:'0',intel:'0',libraryCode:'0',trim:'1'\),flagsViewOpen:'1',fontScale:14,fontUsePx:'0',j:1,lang:c%2B%2B,libs:!\(\),options:'-std%3Dc%2B%2B20+-O0+-fsanitize%3Daddress+-g3',overrides:!\(\),selection:\(endColumn:1,endLineNumber:1,positionColumn:1,positionLineNumber:1,selectionStartColumn:1,selectionStartLineNumber:1,startColumn:1,startLineNumber:1\),source:1\),l:'5',n:'0',o:'+x86-64+gcc+12.2+\(Editor+%231\)',t:'0'\)\),k:33.333333333333336,l:'4',n:'0',o:'',s:0,t:'0'\),\(g:!\(\(h:output,i:\(compilerName:'x86-64+clang+16.0.0',editorid:1,fontScale:14,fontUsePx:'0',j:1,wrap:'1'\),l:'5',n:'0',o:'Output+of+x86-64+gcc+12.2+\(Compiler+%231\)',t:'0'\)\),k:33.33333333333333,l:'4',n:'0',o:'',s:0,t:'0'\)\),l:'2',n:'0',o:'',t:'0'\)\),version:4), [container-overflow](https://godbolt.org/#g:!\(\(g:!\(\(g:!\(\(h:codeEditor,i:\(filename:'1',fontScale:14,fontUsePx:'0',j:1,lang:c%2B%2B,selection:\(endColumn:30,endLineNumber:11,positionColumn:30,positionLineNumber:11,selectionStartColumn:30,selectionStartLineNumber:11,startColumn:30,startLineNumber:11\),source:'%23include+%3Ciostream%3E%0A%23include+%3Cvector%3E%0A%23include+%3Ccstdint%3E%0A%0Avoid+out_of_bounds\(std::vector%3Cuint32_t%3E+const+%26buf\)+%7B%0A+++for+\(int+i+%3D+0%3B+i+%3C%3D+4%3B+%2B%2Bi\)%0A++++++std::cout+%3C%3C+%22buf%5B%22+%3C%3C+i+%3C%3C+%22%5D+%3D+%22+%3C%3C+\(char\)buf%5Bi%5D+%3C%3Cstd::endl%3B%0A%7D%0A%0Aint+main\(\)+%7B%0A+++std::vector%3Cuint32_t%3E+buf%3B%0A+++buf.reserve\(100\)%3B%0A%0A+++buf.push_back\(!'H!'\)%3B%0A+++buf.push_back\(!'e!'\)%3B%0A+++buf.push_back\(!'y!'\)%3B%0A+++out_of_bounds\(buf\)%3B%0A%7D%0A'\),l:'5',n:'0',o:'C%2B%2B+source+%231',t:'0'\)\),k:50,l:'4',m:100,n:'0',o:'',s:0,t:'0'\),\(g:!\(\(h:executor,i:\(argsPanelShown:'1',compilationPanelShown:'0',compiler:clang1701,compilerName:'',compilerOutShown:'0',execArgs:'',execStdin:'',fontScale:14,fontUsePx:'0',j:1,lang:c%2B%2B,libs:!\(\),options:'-fsanitize%3Daddress+-std%3Dc%2B%2B23+-g3+-stdlib%3Dlibc%2B%2B',overrides:!\(\),runtimeTools:!\(\),source:1,stdinPanelShown:'1',wrap:'1'\),l:'5',n:'0',o:'Executor+x86-64+clang+17.0.1+\(C%2B%2B,+Editor+%231\)',t:'0'\)\),header:\(\),k:50,l:'4',n:'0',o:'',s:0,t:'0'\)\),l:'2',n:'0',o:'',t:'0'\)\),version:4), and others. Figures 4 and 5 present another example, where the ASan detects a heap-use-after-free bug and shows the exact location where the related heap memory was allocated and freed.

```cpp
  1    #include <cstddef>
  2
  3    int* allocate_buffer(std::size_t n) {
  4        return new int[n];
  5    }
  6
  7    void increment_value(int* ptr) {
  8        *ptr += 1;
  9    }
 10
 11    int main() {
 12        int* buffer = allocate_buffer(8);
 13        delete [] buffer;
 14        increment_value(&buffer[0]);
 15    }
```

*Figure 4: Example program that uses a buffer that was freed ([built with -fsanitize=address -O0 -g](https://godbolt.org/#g:!\(\(g:!\(\(g:!\(\(h:codeEditor,i:\(filename:)3)*

```text marks
<span class="tint-blue">READ of size 4 at 0x603000000040</span> thread <span class="tint-purple">T0</span>
    #0 0x401201 in increment_value(int*) /app/example.cpp:8
    #1 0x401248 in main /app/example.cpp:14
    #2 0x7fa090a29d8f  (/lib/x86_64-linux-gnu/libc.so.6+0x29d8f) (BuildId:
c289da5071a3399de893d2af81d6a30c62646e1e)
    #3 0x7fa090a29e3f in __libc_start_main (/lib/x86_64-linux-gnu/libc.so.6+0x29e3f)
(BuildId: c289da5071a3399de893d2af81d6a30c62646e1e)
    #4 0x4010c4 in _start (/app/output.s+0x4010c4) (BuildId:
66da66c1949dd7dbdd05b93a0dddc29539db8671)

<span class="tint-blue">0x603000000040 is located 0 bytes inside of 32-byte region
[0x603000000040,0x603000000060)</span>
<span class="tint-purple">freed by thread T0</span> here:
    #0 0x7fa0911e36e8 in operator delete[](void*)
(/opt/compiler-explorer/gcc-13.2.0/lib64/libasan.so.8+0xdd6e8) (BuildId:
53df075b42b04e0fd573977feeb6ac6e330cfaaa)
    #1 0x40123c in main /app/example.cpp:13
    #2 0x7fa090a29d8f  (/lib/x86_64-linux-gnu/libc.so.6+0x29d8f) (BuildId:
c289da5071a3399de893d2af81d6a30c62646e1e)

<span class="tint-purple">previously allocated by thread T0</span> here:
    #0 0x7fa0911e2cd8 in operator new[](unsigned long)
(/opt/compiler-explorer/gcc-13.2.0/lib64/libasan.so.8+0xdccd8) (BuildId:
53df075b42b04e0fd573977feeb6ac6e330cfaaa)
    #1 0x4011bc in allocate_buffer(unsigned long) /app/example.cpp:4
    #2 0x401225 in main /app/example.cpp:12
    #3 0x7fa090a29d8f  (/lib/x86_64-linux-gnu/libc.so.6+0x29d8f) (BuildId:
c289da5071a3399de893d2af81d6a30c62646e1e)
```

*Figure 5: Excerpt of ASan report from running the program from figure 4*

For more ASan examples, refer to the [LLVM tests code](https://github.com/llvm/llvm-project/tree/1253e535bd421b955cce1c67ed4304f2ae9bcdfd/compiler-rt/test/asan/TestCases) or [Microsoft’s documentation](https://learn.microsoft.com/en-us/cpp/sanitizers/asan-error-examples?view=msvc-170#errors-with-examples).

## Building blocks of ASan

ASan is built upon two key concepts: shadow memory and redzones. Shadow memory is a dedicated memory region that stores metadata about the application’s memory. Redzones are special memory regions placed in between objects in memory (e.g., variables on the stack or heap allocations) so that ASan can detect attempts to access memory outside of the intended boundaries.

### Shadow memory

Shadow memory is allocated at a high address of the program, and ASan modifies its data throughout the lifetime of the process. Each byte in shadow memory describes the accessibility status of a corresponding memory chunk that can potentially be accessed by the process. Those memory chunks, typically referred to as “granules,” are commonly 8 bytes in size and are aligned to their size (the granule size is set in GCC/LLVM code). Figure 6 shows the mapping between granules and process memory.

![Logical division of process memory and corresponding shadow memory bytes](../../assets/posts/understanding-addresssanitizer-better-memory-safety-for-your-code/640da9481d3cc39141f0fae6c6034ee6-hu-13344c4851710b3d.webp)

*Figure 6: Logical division of process memory and corresponding shadow memory bytes*

The shadow memory values detail whether a given granule can be fully or partially addressable (accessible by the process), or whether the memory should not be touched by the process. In the latter case, we call this memory “poisoned,” and the corresponding shadow memory byte value details the reason why ASan thinks so. The shadow memory values legend is printed by ASan along with its reports. Figure 7 shows this legend.

```text marks
Shadow byte legend (one shadow byte represents 8 application bytes):
 Addressable:           00
 Partially addressable: 01 02 03 04 05 06 07
 Heap left redzone:       <span class="tint-red">fa</span>
 Freed heap region:       <span class="tint-purple">fd</span>
 Stack left redzone:      <span class="tint-red">f1</span>
 Stack mid redzone:       <span class="tint-red">f2</span>
 Stack right redzone:     <span class="tint-red">f3</span>
 Stack after return:      <span class="tint-purple">f5</span>
 Stack use after scope:   <span class="tint-purple">f8</span>
 Global redzone:          <span class="tint-red">f9</span>
 Global init order:       <span class="tint-blue">f6</span>
 Poisoned by user:        <span class="tint-blue">f7</span>
 Container overflow:      <span class="tint-blue">fc</span>
 Array cookie:            <span class="tint-red">ac</span>
 Intra object redzone:    <span class="tint-orange">bb</span>
 ASan internal:           <span class="tint-orange">fe</span>
 Left alloca redzone:     <span class="tint-blue">ca</span>
 Right alloca redzone:    <span class="tint-blue">cb</span>
```

*Figure 7: Shadow memory legend (the values are displayed in hexadecimal format)*

By updating the state of shadow memory during the process execution, ASan can verify the validity of memory accesses by checking the granule’s value (and so its accessibility status). If a memory granule is fully accessible, a corresponding shadow byte is set to zero. Conversely, if the whole granule is poisoned, the value is negative. If the granule is partially addressable—i.e., only the first N bytes may be accessed and the rest shouldn’t—then the number N of addressable bytes is stored in the shadow memory. For example, freed memory on the heap is described with value **`fd`** and shouldn’t be used by the process until it’s allocated again. This allows for detecting [use-after-free](https://owasp.org/www-community/vulnerabilities/Using_freed_memory) bugs, which often lead to serious security vulnerabilities.

Partially addressable granules are very common. One example may be a buffer on a heap of a size that is not 8-byte-aligned; another may be a variable on the stack that has a size smaller than 8 bytes.

### Redzones

Redzones are memory regions inserted into the process memory (and so reflected in shadow memory) that act as buffer zones, separating different objects in memory with poisoned memory. As a result, compiling a program with ASan changes its memory layout.

Let’s look at the shadow memory for the program shown in figure 8, where we introduced three variables on the stack: “buf,” an array of six items each of 2 bytes, and “a” and “b” variables of 2 and 1 bytes.

```cpp
int main() {
    volatile short buf[6], a=0;
    volatile char b=1;
    // trigger out-of-bounds so ASan shows
    // shadow bytes around the buggy access
    buf[10] = a+b;
}
```

*Figure 8: Example program with an out of bounds memory access error [detected by ASan](https://godbolt.org/#g:!\(\(g:!\(\(g:!\(\(h:codeEditor,i:\(filename:) (built with -fsanitize=address -O0 -g3)*

Running the program with ASan, as in figure 9, shows us that the problematic memory access hit the “stack right redzone” as marked by the “\[f3\]” shadow memory byte. Note that ASan marked this byte with the arrow before the address and the brackets around the value.

```text marks
<strong>$ gcc -fsanitize=address -O0 -g3 ./example.cpp && ./a.out</strong>
…
SUMMARY: AddressSanitizer: stack-buffer-overflow (/root/a.out+0x12b2) in main
Shadow bytes around the buggy address:
  0x1000593a1dc0: 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00
  0x1000593a1dd0: 00 00 00 00 00 00 00 00 <strong><span class="tint-red">f1 f1 f1 f1</span> 01 <span class="tint-red">f2</span> 02 <span class="tint-red">f2</span></strong>
=>0x1000593a1de0: <strong>00 04[<span class="tint-red">f3</span>]<span class="tint-red">f3</span></strong> 00 00 00 00 00 00 00 00 00 00 00 00
  0x1000593a1df0: 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00
```

*Figure 9: Shadow bytes describing memory area around stack variables from figure 8. Note that the byte **01** corresponds to the variable “b,” the **02** to variable “a,” and “**00 04**” to the buf array.*

This shadow memory along with the corresponding process memory is shown in figure 10. ASan would detect accesses to the bytes colored in red and report them as errors.

![Memory layout with ASan. Each cell represents one byte.](../../assets/posts/understanding-addresssanitizer-better-memory-safety-for-your-code/65369a6cdd063859cfcadcbe47fa6d3d-hu-158efc9317b06f50.webp)

*Figure 10: Memory layout with ASan. Each cell represents one byte.*

Without ASan, the “a,” “b,” and “buf” variables would likely be next to each other, without any padding between them. The padding was added by the fact that the variables must be partially addressable and because redzones were added in between them as well as before and after them.

Redzones are not added between elements in arrays or in between member variables in structures. This is due to the fact that it would simply break many applications that depend upon the structure layout, their sizes, or simply on the fact that arrays are contiguous in memory.

Sadly, ASan also doesn’t [poison the structure padding bytes](https://github.com/google/sanitizers/wiki/AddressSanitizerIntraObjectOverflow), since they may be accessed by valid programs when a whole structure is copied (e.g., with the [`memcpy` function](https://man7.org/linux/man-pages/man3/memcpy.3.html)).

## How does ASan instrumentation work?

ASan instrumentation is fully dependent on the compiler; however, implementations are very similar between compilers. Its shadow memory has the same layout and uses the same values in LLVM and GCC, [as the latter is based on the former](https://github.com/gcc-mirror/gcc/tree/master/libsanitizer). The instrumented code also calls to special functions defined in [compiler-rt](https://compiler-rt.llvm.org/), a low-level runtime library from LLVM. It is worth noting that there are also shared or static versions of the ASan libraries, though this [may vary based on a compiler](https://devblogs.microsoft.com/cppblog/addresssanitizer-asan-for-windows-with-msvc/#compiling-with-asan-from-the-console) or environment.

The ASan instrumentation adds checks to the program code to validate legality of the program’s memory accesses. Those checks are performed by comparing the address and size of the access against the shadow memory. The shadow memory mapping and encoding of values (the fact that granules are of 8 bytes in size) allow ASan to efficiently detect memory access errors and provide valuable insight into the problems encountered.

Let’s look at a simple C++ example compiled and tested on x86-64, where the touch function accesses 8 bytes at the address given in the argument (the touch function takes a pointer to a pointer and dereferences it):

```cpp
void* touch(void **ptr) {
    return *ptr;
}
```

*Figure 11: A function accessing memory area of size 8 bytes*

Without ASan, the function has a very simple assembly code:

```asm
touch(void**):                            # @touch(void**)
        mov     rax, qword ptr [rdi]      # read value from address given in the argument
                                          # and save it in rax
        ret                               # return (return value in is in rax)
```

*Figure 12: The function from figure 11 [compiled without ASan](https://godbolt.org/#g:!\(\(g:!\(\(g:!\(\(h:codeEditor,i:\(filename:)*

Figure 13 shows that, when compiling code from figure 11 with ASan, a check is added that confirms if the access is correct (i.e., if the whole granule is accessed). We can see that the address that we are going to access is first divided by 8 (`shr rax, 3` instruction) to compute its offset in the shadow memory. Then, the program checks if the shadow memory byte is zero; if it’s not, it calls to the `__asan_report_load8` function, which makes ASan to report the memory access violation. The byte is checked against zero, because zero means that 8 bytes are accessible, whereas the memory dereference that the program performs returns another pointer, which is of course of 8 bytes in size.

```asm
touch(void**):                                    # @touch(void**)
        push    rax
        mov     rax, rdi
        shr     rax, 3                            # integer division by 8 of the address
                                                  # id of the granule is saved in rax
        cmp     byte ptr [rax + 2147450880], 0    # shadow byte compared with 0
                                                  # checks if the whole granule is
addressable
        jne     .LBB0_2                           # if not 0 then jump to the error label
        mov     rax, qword ptr [rdi]
        pop     rcx
        ret
.LBB0_2:
        call    __asan_report_load8@PLT           # call ASan report function
```

*Figure 13: The function from Figure 11 [compiled with ASan using Clang 15](https://godbolt.org/#g:!\(\(g:!\(\(g:!\(\(h:codeEditor,i:\(filename:)*

For comparison, we can see that the gcc compiler generates similar code (figure 14) as by LLVM (figure 13):

```asm
touch(void**):
        mov     rax, rdi
        shr     rax, 3                       # divide by 8
        cmp     BYTE PTR [rax+2147450880], 0 # check if granule is fully addressable
        jne     .L7                          # if not, jump to the error label
        mov     rax, QWORD PTR [rdi]
        ret
.L7:
        push    rax
        call    __asan_report_load8
```

*Figure 14: The function from Figure 11 [compiled with ASan using gcc 12](https://godbolt.org/#g:!\(\(g:!\(\(g:!\(\(h:codeEditor,i:\(filename:)*

Of course, if the program accessed a smaller region, a different check would have to be generated by the compiler. This is shown in figures 15 and 16, where the program accesses just a single byte.

```cpp
char touch(char *ptr) {
    return *ptr;
}
```

*Figure 15: A function accessing memory area smaller than a granule*

Now the function accesses a single byte that may be at the beginning, middle, or the end of a granule, and every granule may be fully addressable, partially addressable, or fully poisoned. The shadow memory byte is first checked against zero, and if it doesn’t match, a detailed check is performed (starting from the `.LBB0_1` label). This check will raise an error if the granule is partially addressable and a poisoned byte is accessed (from a poisoned suffix) or if the granule is fully poisoned. (GCC [generates similar code](https://docs.google.com/document/d/1ZgJIVx5sUZSFgWhehW3K8KCZ_n4ytFN95o68_R-U2n0/edit#:~:text=it%20too%20much%3F-,Compiler%20Explorer,-godbolt.org).)

```asm
touch(char*):                             # @touch(char*)
        push    rax
        mov     rax, rdi
        shr     rax, 3                             # Calculate granules id
        movzx   eax, byte ptr [rax + 2147450880]   # Read shadow memory byte value
        test    al, al                             # Check if it’s zero
                                                   # if yes, address is in fully
addressable granule
        jne     .LBB0_1                            # if not, jump to more detailed check
.LBB0_2:
        movzx   eax, byte ptr [rdi]
        pop     rcx
        ret
.LBB0_1:
        mov     ecx, edi
        and     cl, 7                              # calculate which byte in granule is
accessed
        cmp     cl, al                             # check if its number is smaller than
number of addressable bytes in shadow memory
                                                   # notice that all fully poisoned
granules are described by negative value
        jl      .LBB0_2                            # if bytes number is smaller, jump to
label with standard execution
        call    __asan_report_load1@PLT            # otherwise call asan error function
```

*Figure 16: An example of a more complex check, confirming legality of the access in function from figure 15, [compiled with Clang 15](https://godbolt.org/#g:!\(\(g:!\(\(g:!\(\(h:codeEditor,i:\(filename:)*

## Can you spot the problem above?

You may have noticed in figures 12-14 that access to poisoned memory may not be detected if the address we read 8 bytes from is unaligned. For such an unaligned memory access, its first and last bytes are in different granules.

The following snippet illustrates a scenario when the address of variable ptr is increased by three and the touch function touches an unaligned address.

```cpp
void *touch(void **ptr) {
    return *ptr;
}

int main() {
    char a[10];
    void *ptr = (void *) &a[2]; // Creates a variable ptr
    void **arg = (void **)( 3 + (long long)&ptr); // Points on the middle of the ptr
variable, ends after it

    void *ptr2 = touch(arg);

    return ptr == ptr2;
}
```

*Figure 17: Code accessing unaligned memory of size 8 [may not be detected by ASan in Clang 15](https://godbolt.org/#g:!\(\(g:!\(\(g:!\(\(h:codeEditor,i:\(filename:)*

The incorrect access from figure 17 is not detected when it is compiled with Clang 15, but it [is detected by GCC 12](https://godbolt.org/#g:!\(\(g:!\(\(g:!\(\(h:codeEditor,i:\(filename:'1',fontScale:14,fontUsePx:'0',j:1,lang:c%2B%2B,selection:\(endColumn:7,endLineNumber:1,positionColumn:7,positionLineNumber:1,selectionStartColumn:7,selectionStartLineNumber:1,startColumn:7,startLineNumber:1\),source:'void+*+touch\(void+**ptr\)+%7B%0A++++return+*ptr%3B%0A%7D%0A%0Aint+main\(\)+%7B%0A++++char+a%5B10%5D%3B%0A++++void+*ptr+%3D+\(void+*\)+%26a%5B2%5D%3B%0A++++void+**arg+%3D+\(void+**\)\(+3+%2B+\(long+long\)%26ptr\)%3B%0A++++void+*ptr2+%3D+touch\(arg\)%3B%0A++++return+ptr+%3D%3D+ptr2%3B%0A%7D%0A'\),l:'5',n:'0',o:'C%2B%2B+source+%231',t:'0'\)\),k:33.333333333333336,l:'4',n:'0',o:'',s:0,t:'0'\),\(g:!\(\(h:compiler,i:\(compiler:g122,deviceViewOpen:'1',filters:\(b:'0',binary:'1',binaryObject:'1',commentOnly:'0',demangle:'0',directives:'0',execute:'0',intel:'0',libraryCode:'0',trim:'1'\),flagsViewOpen:'1',fontScale:14,fontUsePx:'0',j:1,lang:c%2B%2B,libs:!\(\),options:'-std%3Dc%2B%2B20+-O3+-fsanitize%3Daddress',selection:\(endColumn:1,endLineNumber:1,positionColumn:1,positionLineNumber:1,selectionStartColumn:1,selectionStartLineNumber:1,startColumn:1,startLineNumber:1\),source:1\),l:'5',n:'0',o:'+x86-64+gcc+12.2+\(Editor+%231\)',t:'0'\)\),k:33.333333333333336,l:'4',n:'0',o:'',s:0,t:'0'\),\(g:!\(\(h:output,i:\(compilerName:'x86-64+clang+16.0.0',editorid:1,fontScale:14,fontUsePx:'0',j:1,wrap:'1'\),l:'5',n:'0',o:'Output+of+x86-64+gcc+12.2+\(Compiler+%231\)',t:'0'\)\),k:33.33333333333333,l:'4',n:'0',o:'',s:0,t:'0'\)\),l:'2',n:'0',o:'',t:'0'\)\),version:4) as long as the function is [inlined](https://en.wikipedia.org/wiki/Inline_expansion). If we force non-inlining with `__attribute__ ((noinline))`, [GCC won’t detect it either](https://godbolt.org/#g:!\(\(g:!\(\(g:!\(\(h:codeEditor,i:\(filename:'1',fontScale:14,fontUsePx:'0',j:1,lang:c%2B%2B,selection:\(endColumn:5,endLineNumber:1,positionColumn:5,positionLineNumber:1,selectionStartColumn:5,selectionStartLineNumber:1,startColumn:5,startLineNumber:1\),source:'void*+__attribute__+\(\(noinline\)\)+touch\(void+**ptr\)+%7B%0A++++return+*ptr%3B%0A%7D%0A%0Aint+main\(\)+%7B%0A++++char+a%5B10%5D%3B%0A++++void+*ptr+%3D+\(void+*\)+%26a%5B2%5D%3B%0A++++void+**arg+%3D+\(void+**\)\(+3+%2B+\(long+long\)%26ptr\)%3B%0A++++void+*ptr2+%3D+touch\(arg\)%3B%0A++++return+ptr+%3D%3D+ptr2%3B%0A%7D%0A'\),l:'5',n:'0',o:'C%2B%2B+source+%231',t:'0'\)\),k:33.333333333333336,l:'4',n:'0',o:'',s:0,t:'0'\),\(g:!\(\(h:compiler,i:\(compiler:g122,deviceViewOpen:'1',filters:\(b:'0',binary:'1',binaryObject:'1',commentOnly:'0',demangle:'0',directives:'0',execute:'0',intel:'0',libraryCode:'0',trim:'1'\),flagsViewOpen:'1',fontScale:14,fontUsePx:'0',j:1,lang:c%2B%2B,libs:!\(\),options:'-std%3Dc%2B%2B20+-O3+-fsanitize%3Daddress',selection:\(endColumn:1,endLineNumber:1,positionColumn:1,positionLineNumber:1,selectionStartColumn:1,selectionStartLineNumber:1,startColumn:1,startLineNumber:1\),source:1\),l:'5',n:'0',o:'+x86-64+gcc+12.2+\(Editor+%231\)',t:'0'\)\),k:33.333333333333336,l:'4',n:'0',o:'',s:0,t:'0'\),\(g:!\(\(h:output,i:\(compilerName:'x86-64+clang+16.0.0',editorid:1,fontScale:14,fontUsePx:'0',j:1,wrap:'1'\),l:'5',n:'0',o:'Output+of+x86-64+gcc+12.2+\(Compiler+%231\)',t:'0'\)\),k:33.33333333333333,l:'4',n:'0',o:'',s:0,t:'0'\)\),l:'2',n:'0',o:'',t:'0'\)\),version:4). It seems that when GCC is aware of address manipulations that may result in unaligned addressing, it generates a more [robust](https://godbolt.org/#g:!\(\(g:!\(\(g:!\(\(h:codeEditor,i:\(filename:'1',fontScale:14,fontUsePx:'0',j:1,lang:c%2B%2B,selection:\(endColumn:1,endLineNumber:1,positionColumn:1,positionLineNumber:1,selectionStartColumn:1,selectionStartLineNumber:1,startColumn:1,startLineNumber:1\),source:'void*+__attribute__+\(\(noinline\)\)+touch\(void+**ptr\)+%7B%0A++++void+**arg+%3D+\(void+**\)\(+1+%2B+\(long+long\)ptr\)%3B%0A++++return+*arg%3B%0A%7D%0A%0Aint+main\(\)+%7B%0A++++char+a%5B10%5D%3B%0A++++void+*ptr+%3D+\(void+*\)+%26a%5B2%5D%3B%0A++++void+**arg+%3D+\(void+**\)\(+-1+%2B+\(long+long\)%26ptr\)%3B%0A++++void+*ptr2+%3D+touch\(arg\)%3B%0A++++return+ptr+%3D%3D+ptr2%3B%0A%7D%0A'\),l:'5',n:'0',o:'C%2B%2B+source+%231',t:'0'\)\),k:33.333333333333336,l:'4',n:'0',o:'',s:0,t:'0'\),\(g:!\(\(h:compiler,i:\(compiler:g122,deviceViewOpen:'1',filters:\(b:'0',binary:'1',binaryObject:'1',commentOnly:'0',demangle:'0',directives:'0',execute:'0',intel:'0',libraryCode:'0',trim:'1'\),flagsViewOpen:'1',fontScale:14,fontUsePx:'0',j:1,lang:c%2B%2B,libs:!\(\),options:'-std%3Dc%2B%2B20+-O3+-fsanitize%3Daddress',selection:\(endColumn:1,endLineNumber:1,positionColumn:1,positionLineNumber:1,selectionStartColumn:1,selectionStartLineNumber:1,startColumn:1,startLineNumber:1\),source:1\),l:'5',n:'0',o:'+x86-64+gcc+12.2+\(Editor+%231\)',t:'0'\)\),k:33.333333333333336,l:'4',n:'0',o:'',s:0,t:'0'\),\(g:!\(\(h:output,i:\(compilerName:'x86-64+clang+16.0.0',editorid:1,fontScale:14,fontUsePx:'0',j:1,wrap:'1'\),l:'5',n:'0',o:'Output+of+x86-64+gcc+12.2+\(Compiler+%231\)',t:'0'\)\),k:33.33333333333333,l:'4',n:'0',o:'',s:0,t:'0'\)\),l:'2',n:'0',o:'',t:'0'\)\),version:4) check that [detects the invalid access](https://godbolt.org/#g:!\(\(g:!\(\(g:!\(\(h:codeEditor,i:\(filename:'1',fontScale:14,fontUsePx:'0',j:1,lang:c%2B%2B,selection:\(endColumn:31,endLineNumber:9,positionColumn:31,positionLineNumber:9,selectionStartColumn:31,selectionStartLineNumber:9,startColumn:31,startLineNumber:9\),source:'void*+__attribute__+\(\(noinline\)\)+touch\(void+**ptr\)+%7B%0A++++void+**arg+%3D+\(void+**\)\(+1+%2B+\(long+long\)ptr\)%3B%0A++++return+*arg%3B%0A%7D%0A%0Aint+main\(\)+%7B%0A++++char+a%5B10%5D%3B%0A++++void+*ptr+%3D+\(void+*\)+%26a%5B2%5D%3B%0A++++void+**arg+%3D+\(void+**\)\(+-2+%2B+\(long+long\)%26ptr\)%3B%0A++++void+*ptr2+%3D+touch\(arg\)%3B%0A++++return+ptr+%3D%3D+ptr2%3B%0A%7D%0A'\),l:'5',n:'0',o:'C%2B%2B+source+%231',t:'0'\)\),k:33.333333333333336,l:'4',n:'0',o:'',s:0,t:'0'\),\(g:!\(\(h:compiler,i:\(compiler:g122,deviceViewOpen:'1',filters:\(b:'0',binary:'1',binaryObject:'1',commentOnly:'0',demangle:'0',directives:'0',execute:'0',intel:'0',libraryCode:'0',trim:'1'\),flagsViewOpen:'1',fontScale:14,fontUsePx:'0',j:1,lang:c%2B%2B,libs:!\(\),options:'-std%3Dc%2B%2B20+-O3+-fsanitize%3Daddress',selection:\(endColumn:1,endLineNumber:1,positionColumn:1,positionLineNumber:1,selectionStartColumn:1,selectionStartLineNumber:1,startColumn:1,startLineNumber:1\),source:1\),l:'5',n:'0',o:'+x86-64+gcc+12.2+\(Editor+%231\)',t:'0'\)\),k:33.333333333333336,l:'4',n:'0',o:'',s:0,t:'0'\),\(g:!\(\(h:output,i:\(compilerName:'x86-64+clang+16.0.0',editorid:1,fontScale:14,fontUsePx:'0',j:1,wrap:'1'\),l:'5',n:'0',o:'Output+of+x86-64+gcc+12.2+\(Compiler+%231\)',t:'0'\)\),k:33.33333333333333,l:'4',n:'0',o:'',s:0,t:'0'\)\),l:'2',n:'0',o:'',t:'0'\)\),version:4) correctly.

## ASan’s limitations and quirks

While ASan may miss some bugs, it is important to note that it does not report any false positives if used properly. This means that if it detects a bug, it must be a valid bug in the code, or, a part of the code was not linked with ASan properly (assuming that ASan itself doesn’t have bugs).

However, the ASan implementation in GCC and LLVM include the following limitations or/and quirks:

-   Redzones are not added between variables in structures.
-   Redzones are not added between array elements.
-   [Padding in structures](https://en.wikipedia.org/wiki/Data_structure_alignment#Typical_alignment_of_C_structs_on_x86) is not poisoned ([example](https://godbolt.org/#g:!\(\(g:!\(\(g:!\(\(h:codeEditor,i:\(filename:'1',fontScale:14,fontUsePx:'0',j:1,lang:c%2B%2B,selection:\(endColumn:1,endLineNumber:2,positionColumn:1,positionLineNumber:2,selectionStartColumn:1,selectionStartLineNumber:2,startColumn:1,startLineNumber:2\),source:'%23include+%3Ciostream%3E%0A%0Aclass+X+%7B%0A++++public:%0A++++char+c%3B%0A++++int+n%3B%0A%7D%3B%0A%0A%0Achar+inc\(char+*ptr\)+%7B%0A++++return+*ptr%3B%0A%7D%0A%0Aint+main\(\)+%7B%0A++++X+x%3B%0A++++inc\(%26x.c+%2B+1\)%3B%0A++++std::cout+%3C%3C+%22Ok%22+%3C%3C+std::endl%3B%0A%7D%0A'\),l:'5',n:'0',o:'C%2B%2B+source+%231',t:'0'\)\),k:33.333333333333336,l:'4',n:'0',o:'',s:0,t:'0'\),\(g:!\(\(h:compiler,i:\(compiler:clang1500,deviceViewOpen:'1',filters:\(b:'0',binary:'1',binaryObject:'1',commentOnly:'0',demangle:'0',directives:'0',execute:'0',intel:'0',libraryCode:'0',trim:'1'\),flagsViewOpen:'1',fontScale:14,fontUsePx:'0',j:1,lang:c%2B%2B,libs:!\(\),options:'-std%3Dc%2B%2B20+-O3+-stdlib%3Dlibc%2B%2B+-fsanitize%3Daddress',selection:\(endColumn:1,endLineNumber:1,positionColumn:1,positionLineNumber:1,selectionStartColumn:1,selectionStartLineNumber:1,startColumn:1,startLineNumber:1\),source:1\),l:'5',n:'0',o:'+x86-64+clang+15.0.0+\(Editor+%231\)',t:'0'\)\),k:33.333333333333336,l:'4',n:'0',o:'',s:0,t:'0'\),\(g:!\(\(h:output,i:\(compilerName:'x86-64+clang+16.0.0',editorid:1,fontScale:14,fontUsePx:'0',j:1,wrap:'1'\),l:'5',n:'0',o:'Output+of+x86-64+clang+15.0.0+\(Compiler+%231\)',t:'0'\)\),k:33.33333333333333,l:'4',n:'0',o:'',s:0,t:'0'\)\),l:'2',n:'0',o:'',t:'0'\)\),version:4)).
-   Access to allocated, but not yet used, memory in a container won’t be detected, unless the container annotates itself like C++’s `std::vector`, `std::deque`, or `std::string` (in some cases). Note that `std::basic_string` (with external buffers) and `std::deque` are annotated in libc++ (thanks to our patches) while std::string is also annotated in [Microsoft C++ standard library](https://devblogs.microsoft.com/cppblog/stdstring-now-supports-address-sanitizer/).
-   Incorrect access to memory managed by a custom allocator won’t raise an error unless the allocator performs annotations.
-   Only suffixes of a memory granule may be poisoned; therefore, access before an unaligned object may not be detected.
-   ASan may not detect memory errors if a random address is accessed. As long as the random number generator returns an addressable address, access won’t be considered incorrect
-   ASan doesn’t understand context and only checks values in shadow memory. If a random address being accessed is annotated as some error in shadow memory, ASan will correctly report that error, even if its bug title may not make much sense.
-   Because ASan does not understand what programs are intended to do, accessing an array with an incorrect index may not be detected if the resulting address is still addressable, as shown in figure 18.

```cpp
int main() {
    int A[3] = {1, 2, 3}, B[3] = {11, 22, 33}; // Creates two arrays on stack, A and B
    // values in A are: 1, 2, 3
    // values in B are: 11, 12, 13

    int diff = B-A; // calculate distance between pointers addresses of B and A
    // it is calculated as a distance between int pointers

    std::cout << A[diff + 1] << std::endl;
    // Prints A
    // diff + 1 may be a negative number or a big number,
    //   but it’s outside of memory area of A
    // However, it’s same as *(A + diff + 1), which equals B[1].
}
```

*Figure 18: Access to memory that is addressable but out of bounds of the array. [There is no error detected.](https://godbolt.org/#g:!\(\(g:!\(\(g:!\(\(h:codeEditor,i:\(filename:)*

### ASan is not meant for production use

ASan is designed as a debugging tool for use in development and testing environments and it [should not be used on production](https://seclists.org/oss-sec/2016/q1/363). Apart from its overhead, ASan shouldn’t be used for hardening as its use could [compromise the security of a program](https://seclists.org/oss-sec/2016/q1/363). For example, it decreases the effectiveness of [ASLR security mitigation](https://en.wikipedia.org/wiki/Address_space_layout_randomization) by its gigantic shadow memory allocation and it also changes the behavior of the program based on environment variables which could be problematic, e.g., for suid binaries.

If you have any other doubts, you should check the [ASan FAQ](https://github.com/google/sanitizers/wiki/AddressSanitizer#faq) and for hardening your application, refer to [compiler security flags](https://best.openssf.org/Compiler-Hardening-Guides/Compiler-Options-Hardening-Guide-for-C-and-C++.html).

### Poisoning-only suffixes

Because ASan currently has a very limited number of values in shadow memory, it can only poison suffixes of memory granules. In other words, there is no such value encoding in shadow memory to inform ASan that for a granule a given byte is accessible if it follows an inaccessible (poisoned) byte.

As an example, if the third byte in a granule is not poisoned, the previous two bytes are not poisoned as well, even if logic would require them to be poisoned.

It also means that up to seven bytes may not be poisoned, assuming that an object/variable/buffer starts in the middle or at the last byte of a granule.

### False positives due to linking

False positives can occur when only part of a program is built with ASan. These false positives are often (if not always) related to container annotations. For example, linking a library that is both missing instrumentation and modifying annotated objects may result in false positives.

Consider a scenario where the [`push_back`](https://en.cppreference.com/w/cpp/container/vector/push_back) member function of a vector is called. If an object is added at the end of the container in a part of the program that does not have ASan instrumentation, no error will be reported, and the memory where the object is stored will not be unpoisoned. As a result, accessing this memory in the instrumented part of the program will trigger a false positive error.

Similarly, access to poisoned memory in a part of the program that was built without ASan won’t be detected.

To address this situation, the whole application along with all its dependencies should be built with ASan (or at least all parts modifying annotated containers). If this is not possible, you can [turn off container annotations](https://github.com/google/sanitizers/wiki/AddressSanitizerContainerOverflow) by setting the environment variable `ASAN_OPTIONS=detect_container_overflow=0`.

## Do it yourself: user annotations

User annotations may be used to detect incorrect memory accesses—for example, when preallocating a big chunk of memory and managing it with a custom allocator or in a custom container. In other words, user annotations can be used to implement similar checks to those `std::vector` does under the hood in order to detect out-of-bounds access in between the vector’s data+size and data+capacity addresses.

If you want to make your testing even stronger, you can choose to intentionally “poison” certain memory areas yourself. For this, there are two macros you may find useful:

-   `ASAN_POISON_MEMORY_REGION(addr, size)`
-   `ASAN_UNPOISON_MEMORY_REGION(addr, size)`

To use these macros, you need to include the ASan interface header:

```cpp
#include <sanitizer/asan_interface.h>
```

*Figure 19: The ASan API must be included in the program*

This makes poisoning and unpoisoning memory quite simple. The following is an example of how to do this:

```cpp
  1    #include <sanitizer/asan_interface.h>
  2    #include <iostream>
  3
  4    constexpr size_t N = 32;
  5
  6    int main() {
  7      size_t *tab = new size_t[N];
  8      ASAN_POISON_MEMORY_REGION(tab, sizeof(size_t) * N);
  9      std::cout << tab[3] << std::endl;
 10      delete[] tab;
 11    }
```

*Figure 20: A program demonstrating user poisoning and its detection*

The program allocates a buffer on heap, poisons the whole buffer (through user poisoning), and then accesses an element from the buffer. [This access is detected](https://godbolt.org/#g:!\(\(g:!\(\(g:!\(\(h:codeEditor,i:\(filename:'1',fontScale:14,fontUsePx:'0',j:1,lang:c%2B%2B,selection:\(endColumn:2,endLineNumber:11,positionColumn:1,positionLineNumber:1,selectionStartColumn:2,selectionStartLineNumber:11,startColumn:1,startLineNumber:1\),source:'%23include+%3Csanitizer/asan_interface.h%3E%0A%23include+%3Ciostream%3E%0A%0Aconstexpr+size_t+N+%3D+32%3B%0A%0Aint+main\(\)+%7B%0A++++size_t+*tab+%3D+new+size_t%5BN%5D%3B%0A++++ASAN_POISON_MEMORY_REGION\(tab,+sizeof\(size_t\)+*+N\)%3B%0A++++std::cout+%3C%3C+tab%5B3%5D+%3C%3C+std::endl%3B%0A++++delete%5B%5D+tab%3B%0A%7D'\),l:'5',n:'0',o:'C%2B%2B+source+%231',t:'0'\)\),k:33.333333333333336,l:'4',n:'0',o:'',s:0,t:'0'\),\(g:!\(\(h:compiler,i:\(compiler:clang1500,deviceViewOpen:'1',filters:\(b:'0',binary:'1',binaryObject:'1',commentOnly:'0',demangle:'0',directives:'0',execute:'0',intel:'0',libraryCode:'0',trim:'1'\),flagsViewOpen:'1',fontScale:14,fontUsePx:'0',j:1,lang:c%2B%2B,libs:!\(\),options:'-std%3Dc%2B%2B20+-O3+-stdlib%3Dlibc%2B%2B+-fsanitize%3Daddress',selection:\(endColumn:1,endLineNumber:1,positionColumn:1,positionLineNumber:1,selectionStartColumn:1,selectionStartLineNumber:1,startColumn:1,startLineNumber:1\),source:1\),l:'5',n:'0',o:'+x86-64+clang+15.0.0+\(Editor+%231\)',t:'0'\)\),k:33.333333333333336,l:'4',n:'0',o:'',s:0,t:'0'\),\(g:!\(\(h:output,i:\(compilerName:'x86-64+clang+16.0.0',editorid:1,fontScale:14,fontUsePx:'0',j:1,wrap:'1'\),l:'5',n:'0',o:'Output+of+x86-64+clang+15.0.0+\(Compiler+%231\)',t:'0'\)\),k:33.33333333333333,l:'4',n:'0',o:'',s:0,t:'0'\)\),l:'2',n:'0',o:'',t:'0'\)\),version:4) as forbidden, and the program reports a “Poisoned by user” error (**`f7`**). The figure below shows the buffer (poisoned by user) as well as the heap redzone (**`fa`**).

```text marks
<span class="tint-red">==1==ERROR: AddressSanitizer: use-after-poison on address 0x611000000058 at
pc 0x5631065208c7 bp 0x7ffdb03c1750 sp 0x7ffdb03c1748</span>
<span class="tint-blue">READ of size 8 at 0x611000000058 thread T0</span>
   #0 0x5631065208c6 in main /app/example.cpp:9:18
   #1 0x7f02cb2d5082 in __libc_start_main
(/lib/x86_64-linux-gnu/libc.so.6+0x24082) (BuildId:
1878e6b475720c7c51969e69ab2d276fae6d1dee)
   #2 0x56310645f35d in _start (/app/output.s+0x2135d)

<span class="tint-green">0x611000000058 is located 24 bytes inside of 256-byte region
[0x611000000040,0x611000000140)</span>
<span class="tint-purple">allocated by thread T0 here:</span>
   #0 0x56310651e22d in operator new[](unsigned long)
/root/llvm-project/compiler-rt/lib/asan/asan_new_delete.cpp:98:3
   #1 0x56310652075d in main /app/example.cpp:7:19
   #2 0x7f02cb2d5082 in __libc_start_main
(/lib/x86_64-linux-gnu/libc.so.6+0x24082) (BuildId:
1878e6b475720c7c51969e69ab2d276fae6d1dee)

SUMMARY: AddressSanitizer: use-after-poison /app/example.cpp:9:18 in main
Shadow bytes around the buggy address:
  [...]
=>0x0c227fff8000: <span class="tint-red">fa fa fa fa fa fa fa fa</span> f7 f7 f7<span class="tint-red">[</span>f7<span class="tint-red">]</span>f7 f7 f7 f7
  0x0c227fff8010: f7 f7 f7 f7 f7 f7 f7 f7 f7 f7 f7 f7 f7 f7 f7 f7
  0x0c227fff8020: f7 f7 f7 f7 f7 f7 f7 f7 <span class="tint-red">fa fa fa fa fa fa fa fa</span>
  0x0c227fff8030: <span class="tint-red">fa fa fa fa fa fa fa fa fa fa fa fa fa fa fa fa</span>
```

*Figure 21: A part of the error message generated by program from figure 20 while compiled with ASan*

However, if you unpoison part of the buffer (as shown below, for four elements), [no error would be raised](https://godbolt.org/#g:!\(\(g:!\(\(g:!\(\(h:codeEditor,i:\(filename:'1',fontScale:14,fontUsePx:'0',j:1,lang:c%2B%2B,selection:\(endColumn:2,endLineNumber:13,positionColumn:2,positionLineNumber:13,selectionStartColumn:1,selectionStartLineNumber:1,startColumn:1,startLineNumber:1\),source:'%23include+%3Csanitizer/asan_interface.h%3E%0A%23include+%3Ciostream%3E%0A%0Aconstexpr+size_t+N+%3D+32%3B%0A%0Aint+main\(\)+%7B%0A++++size_t+*tab+%3D+new+size_t%5BN%5D%3B%0A++++ASAN_POISON_MEMORY_REGION\(tab,+sizeof\(size_t\)+*+N\)%3B%0A++++//+...%0A++++ASAN_UNPOISON_MEMORY_REGION\(tab,+sizeof\(size_t\)+*+4\)%3B%0A++++std::cout+%3C%3C+tab%5B3%5D+%3C%3C+std::endl%3B%0A++++delete%5B%5D+tab%3B%0A%7D'\),l:'5',n:'0',o:'C%2B%2B+source+%231',t:'0'\)\),k:33.333333333333336,l:'4',n:'0',o:'',s:0,t:'0'\),\(g:!\(\(h:compiler,i:\(compiler:clang1500,deviceViewOpen:'1',filters:\(b:'0',binary:'1',binaryObject:'1',commentOnly:'0',demangle:'0',directives:'0',execute:'0',intel:'0',libraryCode:'0',trim:'1'\),flagsViewOpen:'1',fontScale:14,fontUsePx:'0',j:1,lang:c%2B%2B,libs:!\(\),options:'-std%3Dc%2B%2B20+-O3+-stdlib%3Dlibc%2B%2B+-fsanitize%3Daddress',selection:\(endColumn:1,endLineNumber:1,positionColumn:1,positionLineNumber:1,selectionStartColumn:1,selectionStartLineNumber:1,startColumn:1,startLineNumber:1\),source:1\),l:'5',n:'0',o:'+x86-64+clang+15.0.0+\(Editor+%231\)',t:'0'\)\),k:33.333333333333336,l:'4',n:'0',o:'',s:0,t:'0'\),\(g:!\(\(h:output,i:\(compilerName:'x86-64+clang+16.0.0',editorid:1,fontScale:14,fontUsePx:'0',j:1,wrap:'1'\),l:'5',n:'0',o:'Output+of+x86-64+clang+15.0.0+\(Compiler+%231\)',t:'0'\)\),k:33.33333333333333,l:'4',n:'0',o:'',s:0,t:'0'\)\),l:'2',n:'0',o:'',t:'0'\)\),version:4) while accessing the first four elements. Accessing any further element will raise an error.

```cpp
int main() {
   size_t *tab = new size_t[N];
   ASAN_POISON_MEMORY_REGION(tab, sizeof(size_t) * N);
   // ...
   ASAN_UNPOISON_MEMORY_REGION(tab, sizeof(size_t) * 4);
   std::cout << tab[3] << std::endl;
   delete[] tab;
}
```

*Figure 22: An example of unpoisoning memory by user*

If you want to understand better how those macros impact the code, you can look into [its definition](https://github.com/llvm-mirror/compiler-rt/blob/69445f095c22aac2388f939bedebf224a6efcdaf/include/sanitizer/asan_interface.h#L51-L76) in an ASan interface file.

The `ASAN_POISON_MEMORY_REGION` and `ASAN_UNPOISON_MEMORY_REGION` macros simply invoke the `__asan_poison_memory_region` and `__asan_unpoison_memory_region` functions from the API. However, when a program is compiled without ASan, these macros do nothing beyond evaluating the macro arguments.

## The bug missed by ASan

As we noted previously in the limitations section, ASan does not automatically detect out-of-bound accesses into containers that preallocate memory and manage it. This was also a case we came across during an audit: we found a bug with manual review in code that we were fuzzing and we were surprised the fuzzer did not find it. It turned out that this was because of lack of container overflow detection in the `std::basic_string` and `std::deque` collections in libc++.

This motivated us to get involved in ASan development by developing a proof of concept of those ASan container overflow detections in GCC and LLVM and eventually upstream patches to LLVM.

So what was the bug that ASan missed? Figure 23 shows a minimal example of it. The buggy code compared two containers via an [`std::equal`](https://en.cppreference.com/w/cpp/algorithm/equal) function that took only the `first1`, `last1`, and `first2` iterators, corresponding to the beginning and end of the first sequence and to the beginning of the second sequence for comparison, assuming the same length of the sequences.

However, when the second container is shorter than the first one, this can cause an out-of-bounds read, which was not detected by ASan and which we changed. With our patches, this is finally [detected by ASan](https://godbolt.org/#g:!\(\(g:!\(\(g:!\(\(h:codeEditor,i:\(filename:'1',fontScale:14,fontUsePx:'0',j:1,lang:c%2B%2B,selection:\(endColumn:18,endLineNumber:1,positionColumn:18,positionLineNumber:1,selectionStartColumn:18,selectionStartLineNumber:1,startColumn:18,startLineNumber:1\),source:'%23include+%3Ccstdint%3E%0A%23include+%3Cdeque%3E%0A%0Aint+main\(\)+%7B%0A++++++++std::deque%3Cint32_t%3E+d1+%3D+%7B1,+2,+3,+4,+5,+6,+7,+8,+9,+10%7D%3B%0A++++++++std::deque%3Cint32_t%3E+d2+%3D+%7B1,+2,+3,+4,+5,+6,+7%7D%3B%0A%0A++++++++if\(std::equal\(d1.begin\(\),+d1.end\(\),+d2.begin\(\)\)\)+%7B%0A++++++++++++++++return+0%3B%0A++++++++%7D%0A%0A++++++++return+-1%3B%0A%7D%0A'\),l:'5',n:'0',o:'C%2B%2B+source+%231',t:'0'\)\),k:33.333333333333336,l:'4',n:'0',o:'',s:0,t:'0'\),\(g:!\(\(h:executor,i:\(argsPanelShown:'1',compilationPanelShown:'0',compiler:clang1701,compilerName:'',compilerOutShown:'0',execArgs:'',execStdin:'',fontScale:14,fontUsePx:'0',j:1,lang:c%2B%2B,libs:!\(\),options:'-O0+-fsanitize%3Daddress+-stdlib%3Dlibc%2B%2B',overrides:!\(\),runtimeTools:!\(\),source:1,stdinPanelShown:'1',wrap:'1'\),l:'5',n:'0',o:'Executor+x86-64+clang+17.0.1+\(C%2B%2B,+Editor+%231\)',t:'0'\)\),k:33.333333333333336,l:'4',n:'0',o:'',s:0,t:'0'\),\(g:!\(\(h:executor,i:\(argsPanelShown:'1',compilationPanelShown:'0',compiler:clang1600,compilerName:'',compilerOutShown:'0',execArgs:'',execStdin:'',fontScale:14,fontUsePx:'0',j:2,lang:c%2B%2B,libs:!\(\),options:'-O0+-fsanitize%3Daddress+-stdlib%3Dlibc%2B%2B',overrides:!\(\),runtimeTools:!\(\),source:1,stdinPanelShown:'1',wrap:'1'\),l:'5',n:'0',o:'Executor+x86-64+clang+16.0.0+\(C%2B%2B,+Editor+%231\)',t:'0'\)\),k:33.33333333333333,l:'4',n:'0',o:'',s:0,t:'0'\)\),l:'2',n:'0',o:'',t:'0'\)\),version:4).

```cpp
#include <cstdint>
#include <deque>

int main() {
        std::deque d1 = {1, 2, 3, 4, 5, 6, 7, 8, 9, 10};
        std::deque d2 = {1, 2, 3, 4, 5, 6, 7};

        if(std::equal(d1.begin(), d1.end(), d2.begin())) {
                return 0;
        }

        return -1;
}
```

*Figure 23: Code snippet demonstrating the nature of the bug we found during the audit. Container type was changed for demonstrative purposes.*

## Use ASan to detect more memory safety bugs

We hope our efforts to improve ASan’s state-of-the-art bug detection capabilities will cement its status as a powerful tool for protecting codebases against memory issues.

We’d like to express our sincere gratitude to the entire LLVM community for their support during the development of our ASan annotation improvements. From reviewing code patches and brainstorming implementation ideas to identifying issues and sharing knowledge, their contributions were invaluable. We especially want to thank [vitalybuka](https://github.com/vitalybuka), [ldionne](https://github.com/ldionne), [philnik777](https://github.com/philnik777), and [EricWF](https://github.com/EricWF) for their ongoing support!

We hope this explanation of AddressSanitizer has been insightful and demonstrated its value in hunting down bugs within a codebase. We encourage you to leverage this knowledge to proactively identify and eliminate issues in your own projects. If you successfully detect bugs with the help of the information provided here, we’d love to hear about it! Happy hunting!

If you need help with ASan annotations, [fuzzing](https://appsec.guide/docs/fuzzing/), or anything related to LLVM, [contact us](https://www.trailofbits.com/contact/)! We are happy to help tailor sanitizers or other LLVM tools to your specific needs. If you’d like to read more about our work on compilers, check out the following posts: [VAST](/compilers/finding-bugs-with-mlir-and-vast/) ([GitHub repository](https://github.com/trailofbits/vast)) and [Macroni](/compilers/holy-macroni-a-recipe-for-progressive-language-enhancement/) ([GitHub repository](https://github.com/trailofbits/macroni)).
