---
title: "Typos that omit security features and how to test for them"
description: "During a security audit, I discovered an easy-to-miss typo that unintentionally failed to enable _FORTIFY_SOURCE, which helps detect memory corruption bugs in incorrectly used C functions. We searched, found, and fixed twenty C and C++ bugs on GitHub with this same pattern."
type: review
location: vulnerabilities/mitigations
alsoIn: [secure-engineering/assurance]
authors: ["Dominik Czarnota"]
date: 2023-04-20
image: ../../assets/og/typos-that-omit-security-features-and-how-to-test-for-them.jpg
featured: false
---

During a security audit, I discovered an easy-to-miss typo that unintentionally failed to enable `_FORTIFY_SOURCE`, which helps detect memory corruption bugs in incorrectly used C functions. We searched, found, and fixed twenty C and C++ bugs on GitHub with this same pattern. Here is a list of some of them related to this typo:

-   [microsoft/binskim#777](https://github.com/microsoft/binskim/pull/777)
-   [PowerShell/PowerShell-Native#88](https://github.com/PowerShell/PowerShell-Native/pull/88)
-   [apple-open-source/macos#3](https://github.com/apple-open-source/macos/pull/3): Though this is an unofficial fork, so I reported this further in [Apple’s Feedback Assistant](https://feedbackassistant.apple.com/)
-   [trailofbits/cb-multios#96](https://github.com/trailofbits/cb-multios/pull/96) (Yeah, we also had this issue!)
-   [lavabit/libdime#49](https://github.com/lavabit/libdime/pull/49)
-   [lavabit/magma#155](https://github.com/lavabit/magma/pull/155)
-   [Jackysi/advancedtomato#454](https://github.com/Jackysi/advancedtomato/pull/454)
-   [adaptivecomputing/torque#474](https://github.com/adaptivecomputing/torque/pull/474)
-   [gstrauss/mcdb#14](https://github.com/gstrauss/mcdb/pull/14)
-   [Homegear/Homegear#364](https://github.com/Homegear/Homegear/pull/364)
-   [sergey-dryabzhinsky/dedupsqlfs#235](https://github.com/sergey-dryabzhinsky/dedupsqlfs/pull/235)
-   [randlabs/algorand-windows-node#5](https://github.com/randlabs/algorand-windows-node/pull/5)
-   [rpodgorny/unionfs-fuse#131](https://github.com/rpodgorny/unionfs-fuse/pull/131)
-   [cgaebel/pipe#15](https://github.com/cgaebel/pipe/pull/15)
-   [jkrh/kvms#48](https://github.com/jkrh/kvms/pull/48)
-   [angaza/nexus-embedded#8](https://github.com/angaza/nexus-embedded/pull/8)
-   [hashbang/book#24](https://github.com/hashbang/book/pull/24)

We’ll show you how to test your code to avoid this issue that could make it easier to exploit bugs.

## How source fortification works

The source fortification is a security mitigation that replaces certain function calls with more secure wrappers that perform additional runtime or compile-time checks.

Source fortification is enabled by defining a special macro, “`_FORTIFY_SOURCE=`”, with a value of 1, 2, or 3 and [compiling a program with optimizations](https://github.com/bminor/glibc/blob/c923cd8c496c7f253f327361a65c737233c7ebbd/include/features.h#L411-L412). The higher the value, the more functions fortified or checks performed. Also, the libc library and compiler must support the source fortification option, which is the case for glibc, Apple Libc, gcc, and LLVM/Clang, but not [musl libc](https://wiki.musl-libc.org/roadmap.html#:~:text=Enhanced%20LSB/glibc%20ABI%2Dcompat%2C%20especially%20fortify%20__*_chk%20symbols) and [uClibc-ng](https://elixir.bootlin.com/uclibc-ng/v1.0.42/source/include/features.h#L213). The implementation specifics may also vary. For example, level value 3 was only recently added in [glibc 2.34](https://developers.redhat.com/articles/2022/09/17/gccs-new-fortification-level), but it does not seem to be available in [Apple Libc](https://github.com/apple-oss-distributions/Libc/blob/Libc-1534.40.2/include/secure/_common.h).

The following example shows source fortification in action. Whether or not we enable the mitigation, the resulting binary will call either the strcpy function or its `__strcpy_chk` wrapper:

![Compiler Explorer comparison of assembly generated for strcpy without and with \_FORTIFY\_SOURCE=2, showing the fortified call to \_\_strcpy\_chk with the destination buffer length](../../assets/posts/typos-that-omit-security-features-and-how-to-test-for-them/019c18ef460eef3193065b6fc922461b.jpg)

*Figure 1: [Compiler Explorer](https://godbolt.org/#g:!\(\(g:!\(\(g:!\(\(h:codeEditor,i:\(filename:'1',fontScale:17,fontUsePx:'0',j:1,lang:c%2B%2B,selection:\(endColumn:24,endLineNumber:5,positionColumn:24,positionLineNumber:5,selectionStartColumn:24,selectionStartLineNumber:5,startColumn:24,startLineNumber:5\),source:'%23include+%3Cstring.h%3E%0A%0Aint+main\(int+c,+char*+argv%5B%5D\)+%7B%0A++char+buf%5B10%5D%3B%0A++strcpy\(buf,+argv%5B0%5D\)%3B%0A%7D'\),l:'5',n:'0',o:'C%2B%2B+source+%231',t:'0'\)\),k:23.529370801505742,l:'4',m:17.92452830188679,n:'0',o:'',s:0,t:'0'\),\(g:!\(\(h:compiler,i:\(compiler:g122,deviceViewOpen:'1',filters:\(b:'0',binary:'1',commentOnly:'0',demangle:'0',directives:'0',execute:'0',intel:'0',libraryCode:'0',trim:'1'\),flagsViewOpen:'1',fontScale:16,fontUsePx:'0',j:5,lang:c%2B%2B,libs:!\(\),options:'-O2',selection:\(endColumn:24,endLineNumber:7,positionColumn:24,positionLineNumber:7,selectionStartColumn:24,selectionStartLineNumber:7,startColumn:24,startLineNumber:7\),source:1\),l:'5',n:'0',o:'+x86-64+gcc+12.2+\(Editor+%231\)',t:'0'\)\),header:\(\),l:'4',m:25.39308176100629,n:'0',o:'',s:0,t:'0'\),\(g:!\(\(h:compiler,i:\(compiler:g122,deviceViewOpen:'1',filters:\(b:'0',binary:'1',commentOnly:'0',demangle:'0',directives:'0',execute:'0',intel:'0',libraryCode:'0',trim:'1'\),flagsViewOpen:'1',fontScale:16,fontUsePx:'0',j:1,lang:c%2B%2B,libs:!\(\),options:'-D_FORTIFY_SOURCE%3D2+-O2',selection:\(endColumn:6,endLineNumber:1,positionColumn:6,positionLineNumber:1,selectionStartColumn:6,selectionStartLineNumber:1,startColumn:6,startLineNumber:1\),source:1\),l:'5',n:'0',o:'+x86-64+gcc+12.2+\(Editor+%231\)',t:'0'\)\),header:\(\),l:'4',m:56.68238993710691,n:'0',o:'',s:0,t:'0'\)\),k:100,l:'3',n:'0',o:'',t:'0'\)\),version:4) comparison of the assembly generated by the compiler.*

In this case, the `__strcpy_chk` wrapper function is implemented by glibc ([source](https://github.com/bminor/glibc/blob/48b74865c63840b288bd85b4d8743533b73b339b/debug/strcpy_chk.c#L24-L33)):

```cpp
/* Copy SRC to DEST and check DEST buffer overflow*/
char * __strcpy_chk (char *dest, const char *src, size_t destlen) {
    size_t len = strlen (src);
    if (len >= destlen)
    __chk_fail ();
    return memcpy (dest, src, len + 1);
}
```

*Figure 2: The `__strcpy_chk` function from glibc*

As we can see, the wrapper takes one more argument—the destination buffer size—and then checks if the length of the source is bigger than the destination. If it is, the wrapper calls the `__chk_fail` function, which aborts the process. Figure 1 shows that the compiled code passes the correct length of the dest destination buffer in the `mov edx, 10` instruction.

## Tpying is hard

Since a preprocessor macro determines source fortification, a typo in the macro spelling effectively disables it, and neither the libc nor the compiler catches this issue, unlike typos made in other security hardening options enabled with compiler flags instead of macros.

Effectively, if you pass in “`-DFORTIFY_SOURCE=2 -O2`” instead of “`-D_FORTIFY_SOURCE=2 -O2`” to the compiler, the source fortification won’t be enabled, and the wrapper functions will not be used:

![Compiler Explorer showing that -DFORTIFY\_SOURCE=2, missing the leading underscore, still compiles to a plain strcpy call instead of \_\_strcpy\_chk](../../assets/posts/typos-that-omit-security-features-and-how-to-test-for-them/31c19649e6672cc80168637b1b61a60f.jpg)

*Figure 3: Assembly when making a typo in the `_FORTIFY_SOURCE` macro (created with [Compiler Explorer](https://godbolt.org/#g:!\(\(g:!\(\(g:!\(\(h:codeEditor,i:\(filename:'1',fontScale:17,fontUsePx:'0',j:1,lang:c%2B%2B,selection:\(endColumn:2,endLineNumber:6,positionColumn:2,positionLineNumber:6,selectionStartColumn:2,selectionStartLineNumber:6,startColumn:2,startLineNumber:6\),source:'%23include+%3Cstring.h%3E%0A%0Avoid+example\(char*+source\)+%7B%0A++char+dest%5B10%5D%3B%0A++strcpy\(dest,+source\)%3B%0A%7D'\),l:'5',n:'0',o:'C%2B%2B+source+%231',t:'0'\)\),k:23.529370801505742,l:'4',m:13.827545152240196,n:'0',o:'',s:0,t:'0'\),\(g:!\(\(h:compiler,i:\(compiler:g122,deviceViewOpen:'1',filters:\(b:'0',binary:'1',commentOnly:'0',demangle:'0',directives:'0',execute:'0',intel:'0',libraryCode:'0',trim:'1'\),flagsViewOpen:'1',fontScale:16,fontUsePx:'0',j:5,lang:c%2B%2B,libs:!\(\),options:'-DFORTIFY_SOURCE%3D2+-O2',selection:\(endColumn:1,endLineNumber:1,positionColumn:1,positionLineNumber:1,selectionStartColumn:1,selectionStartLineNumber:1,startColumn:1,startLineNumber:1\),source:1\),l:'5',n:'0',o:'+x86-64+gcc+12.2+\(Editor+%231\)',t:'0'\)\),header:\(\),l:'4',m:17.926386592417185,n:'0',o:'',s:0,t:'0'\),\(g:!\(\(h:compiler,i:\(compiler:g122,deviceViewOpen:'1',filters:\(b:'0',binary:'1',commentOnly:'0',demangle:'0',directives:'0',execute:'0',intel:'0',libraryCode:'0',trim:'1'\),flagsViewOpen:'1',fontScale:16,fontUsePx:'0',j:1,lang:c%2B%2B,libs:!\(\),options:'-D_FORTIFY_SOURCE%3D2+-O2',selection:\(endColumn:12,endLineNumber:8,positionColumn:12,positionLineNumber:8,selectionStartColumn:12,selectionStartLineNumber:8,startColumn:12,startLineNumber:8\),source:1\),l:'5',n:'0',o:'+x86-64+gcc+12.2+\(Editor+%231\)',t:'0'\)\),header:\(\),l:'4',m:68.2460682553426,n:'0',o:'',s:0,t:'0'\)\),k:100,l:'3',n:'0',o:'',t:'0'\)\),version:4))*

I searched for this and similar bug patterns using [grep.app](https://grep.app/search?q=-DFORTIFY_SOURCE%3D), [sourcegraph.com](https://sourcegraph.com/search?q=context:global+-DFORTIFY_SOURCE%3D&patternType=standard&sm=1), and [cs.github.com](https://cs.github.com/?scopeName=All+repos&scope=&q=-DFORTIFY_SOURCE%3D) tools, and I sent 20 pull requests. Three of my pull requests were slightly different outside of the list at the beginning of this post.

-   [kometchtech/docker-build#50](https://github.com/kometchtech/docker-build/pull/50) used “-FORTIFY\_SOURCE=2 -O2”. This is not detected as a compiler error because it is a “`-F<dir>`” flag, which sets “search path for framework include files.”
-   [ned14/quickcpplib#37](https://github.com/ned14/quickcpplib/pull/37) had a typo in the “-fsanitize=safe-stack” compiler flag. Although compilers detect such a typo, the flag was used in a CMake script to determine if the compiler supports the safe stack mitigation. The CMake script never enabled this mitigation because of this typo. I found this case thanks to my colleague, Paweł Płatek, who suggested checking whether compilers detect typos in security-related flags. Although they do, flag typos may still cause issues during compiler feature detection.
-   [OpenImageIO/oiio#3729](https://github.com/OpenImageIO/oiio/pull/3729) was an invalid report/PR since the “-DFORTIFY\_SOURCE=2” option provided a value for a CMake variable that eventually led to setting the proper `_FORTIFY_SOURCE` macro. (However, that is still an unfortunate CMake variable name.)

The three code search tools I used can find more cases like this, but I didn’t send PRs to all of them, like when a project seemed abandoned.

## Testing `_FORTIFY_SOURCE` mitigation

In addition to testing code during continuous integration, developers should also test the results of build systems and the options they have chosen to enable. Apart from helping to detect regressions, this can also help understand what the options really do, like when source fortification is disabled when optimizations are disabled.

So, how do you see if you enabled source fortification correctly? You can scan the symbols used by your binary and ensure that the fortified source functions you expect to be used are really used. A simple Bash script like the one shown below can achieve this:

```bash
if readelf --symbols /bin/ls | grep -q ' __snprintf_chk@'; then
    echo "snprintf is fortified";
else
    echo "snprintf is not fortified";
fi
```

*Figure 3: Simple Bash script to check for a fortified symbol*

However, in practice, you should just scan your binary for security mitigations with a binary analysis tool such as [checksec.rs](https://github.com/etke/checksec.rs), [BinSkim Binary Analyzer](https://github.com/microsoft/binskim), [Pwntools’ checksec](https://docs.pwntools.com/en/stable/commandline.html#pwn-checksec), [checksec.sh](https://github.com/slimm609/checksec.sh) or [winchecksec](https://github.com/trailofbits/winchecksec) (a tool Trail of Bits created for checksec on Windows).

Before using a tool, it’s a good idea to double-check if it works properly. As referenced in the above list of bugs, BinSkim [had a typo](https://github.com/microsoft/binskim/pull/777) in its recommendations text. Another bug, this time in checksec.sh, [resulted in incorrect results](https://twitter.com/disconnect3d_pl/status/1288148580100902913) in “Home Router Security Report 2020.” What was the reason for the bug in checksec.sh? If a scanned binary used stack canaries, the “\_\_stack\_chk\_fail” symbol (used to abort the program if the canary was corrupted) incorrectly accounted for source fortification. This is because checksec.sh looked for a “\_chk” string in the output of the readelf –symbols command, instead of expecting that the symbol name suffix matches the “\_chk” string. This bug appears to be fixed after the issues reported in [slimm609/checksec.sh#103](https://github.com/slimm609/checksec.sh/issues/103) and [slimm609/checksec.sh#130](https://github.com/slimm609/checksec.sh/issues/130) were resolved.

It is also worth noting that both BinSkim and checksec.sh can tell you how many fortifiable functions there are vs. how many are fortified in your binary. How do they do that? BinSkim keeps [a hard-coded list of fortifiable function names](https://github.com/microsoft/binskim/blob/104c0a86cf67dd1461ad3f803d2b8df6b474681d/src/BinSkim.Rules/ElfRules/BA3030.UseGccCheckedFunctions.cs#L21-L94) deduced from [glibc](https://github.com/microsoft/binskim/blob/104c0a86cf67dd1461ad3f803d2b8df6b474681d/src/BuildSamples/ELF/build-test-binaries.sh#L78-L86), and checksec.sh [scans your own glibc to determine those names](https://github.com/slimm609/checksec.sh/blob/66fc226afbc478654b3037fc085d20019ee6055b/src/functions/filecheck.sh#L124-L125). Although this can prevent some false positives, those solutions are still imperfect. What if your binary is linked against a different libc or, in the case of BinSkim, what if glibc added new fortifiable functions? Last but not least, none of the tools detect the actual fortification level used, but perhaps that only impacts the number of fortifiable functions. I am not sure.

## Fun fact: Typo in Nginx

During this research, I also found out that the Nginx package from Debian [had this kind of typo bug](https://salsa.debian.org/nginx-team/nginx/-/commit/6d69e51be08b03bd456a2bcd4dd68adc6bdd7ebd) in the past. Currently, the Nginx package uses a dpkg-buildflags tool that provides the proper macro flag:

```bash
$ dpkg-buildflags --get CPPFLAGS
-Wdate-time -D_FORTIFY_SOURCE=2

$ dpkg-buildflags --get CFLAGS
-g -O2 -fdebug-prefix-map=/tmp/nginx-1.18.0=. -fstack-protector-strong -Wformat -Werror=format-security
```

It is weird that the source fortification and optimization flags are separated into CFLAGS and CPPFLAGS. Wouldn’t some projects use one but not the other and miss some of the options? I haven’t checked that.

## Some wishful thinking

In an ideal world, a compiler would automatically include information about all necessary security mitigations and hardening options in the generated binary. However, we are limited by the incomplete information we must work with.

When testing your build system, there doesn’t seem to be a silver bullet, especially since not all security mitigations are straightforward to check, and some may require analyzing the resulting assembly. We haven’t analyzed the tools exhaustively, but we would probably recommend using checksec.rs or BinSkim for Linux and winchecksec for Windows. We also plan to extend [Blight](https://github.com/trailofbits/blight/issues/43451), our build instrumentation tool, to find the mistakes described in this blog post during build time. Even so, it probably still makes sense to scan the resulting binary to confirm what the compiler and linker are doing.

Finally, [contact us](https://www.trailofbits.com/contact/) if you find this research interesting and you want to secure your software further, as we love to work on hard security problems.
