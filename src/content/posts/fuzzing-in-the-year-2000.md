---
title: "Fuzzing In The Year 2000"
description: "It is time for the second installment of our efforts to reproduce original fuzzing research on modern systems. If you haven’t yet, please read the first part."
type: post
location: fuzzing-testing/fuzzing
alsoIn: []
authors: ["Artem Dinaburg"]
date: 2019-03-28
image: ../../assets/og/fuzzing-in-the-year-2000.jpg
featured: false
---

It is time for the second installment of our efforts to reproduce original fuzzing research on modern systems. If you haven’t yet, please [read the first part](/fuzzing-testing/fuzzing/fuzzing-like-its-1989/). This time we tackle fuzzing on Windows by reproducing the results of “[An Empirical Study of the Robustness of Windows NT Applications Using Random Testing](http://pages.cs.wisc.edu/~bart/fuzz/fuzz-nt.html)” (aka ‘the NT Fuzz Report’) by Justin E. Forrester and Barton P. Miller, published in 2000.

The NT Fuzz Report tested 33 applications on Windows NT and an early release copy of Windows 2000 for susceptibility to malformed window messages and randomly generated mouse and keyboard events. Since Dr. Miller [published the fuzzer code](ftp://ftp.cs.wisc.edu/paradyn/fuzz/fuzz-nt-src.zip), we used **the exact same tools** as the original authors to find bugs in modern Windows applications.

The results were nearly identical: 19 years ago 100% of tested applications crashed or froze when fuzzed with malformed window messages. Today, 93% of tested applications crash or freeze when confronted with the same fuzzer. Among the the applications that did not crash was our old friend, [Calculator](https://github.com/Microsoft/calculator) (Figure 1). We also found a bug (but not a security issue) in Windows.

![Windows Calculator in Programmer mode showing the value 31,337, resized to reveal artifacts left over from fuzzing](../../assets/posts/fuzzing-in-the-year-2000/7fcdd544b0e60b8b1111bfefef5db477.png)

***Figure 1:** Bruised but not beaten. The [recently open-sourced](https://github.com/Microsoft/calculator) Windows Calculator was one of two tested applications that didn’t freeze or crash after facing off against the window message fuzzer from the year 2000. Calculator was resized after fuzzing to showcase artifacts of the fuzzing session.*

## A Quick Introduction to Windows

So what are window messages and why do they crash programs?

Windows applications that display a GUI are driven by events: a mouse move, a button click, a key press, etc. An event-driven application doesn’t do anything until it is notified of an event. Once an event is received, the application takes action based on the event, and then waits for more events. If this sounds familiar, it’s because the architecture is [making a comeback in platforms like node.js](https://medium.freecodecamp.org/understanding-node-js-event-driven-architecture-223292fcbc2d).

[Window messages are the event notification method in Windows.](https://docs.microsoft.com/en-us/windows/desktop/learnwin32/window-messages) Each window message has a [numeric code associated with a particular event](https://wiki.winehq.org/List_Of_Windows_Messages). Each message has one or more parameters, [by convention called lParam and wParam](https://blogs.msdn.microsoft.com/oldnewthing/20031125-00/?p=41713), that specify more details about the event. Examples of such details include the coordinates of mouse movement, what key was pressed, or what text to draw in a window. These messages can be sent by the program itself, by the operating system, or by other programs. They can arrive at any time and in any order, and must be handled by the receiving application.

### Security Implications

Prior to Windows Vista it was possible for a low-privilege process to send messages to a high-privilege process. Using the right combination of messages, it was possible to gain code execution in the high-privilege process. These “[shatter attacks](https://en.wikipedia.org/wiki/Shatter_attack)” have been largely mitigated since Vista with [UIPI](https://en.wikipedia.org/wiki/User_Interface_Privilege_Isolation) and by isolating system services in a separate session.

Mishandling of window messages is unlikely to have a security impact on modern Windows systems for two reasons. First, window messages can’t be sent over the network. Second, crashing or gaining code execution at the same privilege level as you already have is not useful. This was likely apparent to the authors of the NT Fuzz Report. They do not make security claims, but correctly point out that crashes during window message handling imply a lack of rigorous testing.

There are some domains where same-privilege code execution *may* violate a real security boundary. Some applications combine various security primitives to create an artificial privilege level not natively present in the operating system. The prime examples is a browser’s renderer sandbox. Browser vendors are well aware of these issues and [take steps to mitigate them](https://chromium.googlesource.com/chromium/src/+show/lkgr/docs/design/sandbox.md). Another example is antivirus products. Their control panel runs with normal user privileges but is protected against inspection and tampering by other parts of the product.

## Testing Methodology

We used the same core fuzzing code and methodology described in the original NT Fuzz Report to fuzz all applications in our test set. Specifically, in both [SendMessage](https://docs.microsoft.com/en-us/windows/desktop/api/winuser/nf-winuser-sendmessage) and [PostMessage](https://docs.microsoft.com/en-us/windows/desktop/api/winuser/nf-winuser-postmessagea) modes, the fuzzer used three iterations of 500,000 messages with the seed 42 and three iterations of 500,000 messages using the seed 1,337. We saw results after executing just one iteration of each method.

Fuzzing using the “random mouse and keyboard input” method was omitted due to time constraints and the desire to focus purely on window messages. We encourage you to replicate those results as well.

## Caveats

Two minor changes were necessary to use the fuzzer on Windows 10. First was a tiny change to build the fuzzer on 64-bit Windows. The second change was enabling the fuzzer to target a specific window handle via a command line argument. Fuzzing a specific handle was a quick solution to the problem of fuzzing [Universal Windows Platform (UWP)](https://en.wikipedia.org/wiki/Universal_Windows_Platform) applications. The window message fuzzer is oriented to fuzzing windows belonging to a specific process, but UWP applications all display their UI via the same process (Figure 2). This meant that the fuzzer could not target the main window of UWP applications.

![Spy++ process view showing that the Calculator and Calendar UWP app windows both belong to the same ApplicationFrameHost.exe process](../../assets/posts/fuzzing-in-the-year-2000/6c073c7bf1699a4caca0d2d0504de943.png)

***Figure 2:** UWP application windows all belong to the same process (`ApplicationFrameHost.exe`). To fuzz these applications, the original NT fuzzer was modified to allow fuzzing of a user-specified window handle.*

While modifying the fuzzer, a serious flaw was identified: the values selected for the two primary sources of randomized input, the `lParam` and `wParam` arguments to `SendMessage` and `PostMessage`, are limited to 16-bit integers. Both of the arguments are 32-bit on 32-bit Windows, and 64-bit on 64-bit Windows. The problem occurs In `Fuzz.cpp`, where the `lParam` and `wParam` values are set:

```cpp
     wParam = (UINT) rand();
     lParam = (LONG) rand();
```

The rand() function returns a number in the range \[0, 2<sup>16</sup>\], greatly limiting the set of tested values. This bug was purposely preserved during evaluation, to ensure results were accurately comparable against the original work.

## Tested Applications

The NT Fuzz Report tested 33 programs. This reproduction tests just 28 because only one version of each program is used for testing. The Windows software ecosystem has changed substantially since 2000, but there is also a surprising amount of conservation. The Microsoft Office suite features the same programs as the original tests. Netscape Communicator evolved into what is now Firefox. Adobe Acrobat was renamed to Adobe Reader, but is still going strong. Even Winamp made a new release in 2018, allowing for a fair comparison with the original NT Fuzz Report. However, some legacy software has gone the way of the last millenium. Find below the list of changes, and why:

-   **CD Player ⇨ Windows Media Player:** The Windows Media Player has subsumed CD Player functionality.
-   **Eudora ⇨ Windows Mail**: Qualcomm now makes basebands, not email clients. Because Eudora is no longer around, the default Windows email client was tested instead.
-   **Command AntiVirus ⇨ Avast Free Edition:** The Command product is no longer available. It was replaced with Avast, the most popular third-party antivirus vendor.
-   **GSView ⇨ Photos:** The GSView application is no longer maintained. It was replaced with Photos, the default Windows photo viewer.
-   **JavaWorkshop ⇨ NetBeans IDE:** The JavaWorkshop IDE is no longer maintained. NetBeans seemed like a good free alternative that fits the spirit of what should be tested.
-   **Secure CRT ⇨ BitVise SSH:** Secure CRT is still around, but required a very long web form to download a trial version. BitVise SSH offered a quick download.
-   **Telnet ⇨ Putty:** The telnet application still exists on Windows, but now it is a console application. To fuzz a GUI application, we replaced telnet with Putty, a popular open-source terminal emulator for Windows.
-   **Freecell & Solitaire** were run from the [Microsoft Solitaire Collection](https://zone.msn.com/en/mssolitairecollection/default.htm) application in the Windows App Store.

The specific application version appears in the results table. All fuzzing was done on a 64-bit installation of Windows 10 Pro, version 1809 (OS Build 17763.253).

## Results

As mentioned in the NT Fuzz Report, the results should not be treated as security vulnerabilities, but instead a measure of software robustness and quality.

> “Finally, our results form a quantitative starting point from which to judge the relative improvement in software robustness.”
> 
> *From “An Empirical Study of the Robustness of Windows NT Applications Using Random Testing” by Justin E. Forrester and Barton P. Miller*

The numbers are not particularly encouraging, although the situation is improving. In the original NT Fuzz Report, *every* application either crashed or froze when fuzzed. Now, two programs, Calculator and Avast Antivirus, survive the window message fuzzer with no ill effects. Our praise goes to the Avast and Windows Calculator teams for thinking about erroneous window messages. The Calculator team gets additional kudos for [open sourcing Calculator](https://blogs.windows.com/buildingapps/2019/03/06/announcing-the-open-sourcing-of-windows-calculator/) and showing everyone how a high-quality UWP application is built. See Table 1 for all of our fuzzing results, along with the specific version of the software used.

<table style="border-collapse:collapse"><tbody><tr><td style="border:1px solid"><b>Program</b></td><td style="border:1px solid"><b>Version</b></td><td style="border:1px solid"><b>SendMessage</b></td><td style="border:1px solid"><b>PostMessage</b></td></tr><tr><td style="border:1px solid">Microsoft Access</td><td style="border:1px solid">1901</td><td style="border:1px solid;background-color:#f4c7c3">crash</td><td style="border:1px solid;background-color:#f4c7c3">crash</td></tr><tr><td style="border:1px solid">Adobe Reader DC</td><td style="border:1px solid">2019.010.20098</td><td style="border:1px solid;background-color:#f4c7c3">crash</td><td style="border:1px solid;background-color:#b7e1cd">ok</td></tr><tr><td style="border:1px solid">Calculator</td><td style="border:1px solid">10.1812.10048.0</td><td style="border:1px solid;background-color:#b7e1cd">ok</td><td style="border:1px solid;background-color:#b7e1cd">ok</td></tr><tr><td style="border:1px solid">Windows Media Player</td><td style="border:1px solid">12.0.17763.292</td><td style="border:1px solid;background-color:#f4c7c3">crash</td><td style="border:1px solid;background-color:#f4c7c3">crash</td></tr><tr><td style="border:1px solid">Visual Studio Code</td><td style="border:1px solid">1.30.2</td><td style="border:1px solid;background-color:#f4c7c3">crash</td><td style="border:1px solid;background-color:#b7e1cd">ok</td></tr><tr><td style="border:1px solid">Avast Free</td><td style="border:1px solid">19.2.2364</td><td style="border:1px solid;background-color:#b7e1cd">ok</td><td style="border:1px solid;background-color:#b7e1cd">ok</td></tr><tr><td style="border:1px solid">Windows Mail</td><td style="border:1px solid">16005.11231.20182.0</td><td style="border:1px solid;background-color:#f4c7c3">crash</td><td style="border:1px solid;background-color:#f4c7c3">crash</td></tr><tr><td style="border:1px solid">Excel</td><td style="border:1px solid">1901</td><td style="border:1px solid;background-color:#f4c7c3">crash</td><td style="border:1px solid;background-color:#b7e1cd">ok</td></tr><tr><td style="border:1px solid">Adobe FrameMaker</td><td style="border:1px solid">15.0.2.503</td><td style="border:1px solid;background-color:#f4c7c3">crash</td><td style="border:1px solid;background-color:#f4c7c3">crash</td></tr><tr><td style="border:1px solid">Freecell</td><td style="border:1px solid">4.3.2112.0</td><td style="border:1px solid;background-color:#f4c7c3">crash</td><td style="border:1px solid;background-color:#f4c7c3">crash</td></tr><tr><td style="border:1px solid">GhostScript</td><td style="border:1px solid">9.26</td><td style="border:1px solid;background-color:#f4c7c3">crash</td><td style="border:1px solid;background-color:#b7e1cd">ok</td></tr><tr><td style="border:1px solid">Photos</td><td style="border:1px solid">2019.18114.17710.0</td><td style="border:1px solid;background-color:#f4c7c3">crash</td><td style="border:1px solid;background-color:#f4c7c3">crash</td></tr><tr><td style="border:1px solid">GNU Emacs</td><td style="border:1px solid">26.1</td><td style="border:1px solid;background-color:#f4c7c3">crash</td><td style="border:1px solid;background-color:#f4c7c3">crash</td></tr><tr><td style="border:1px solid">IE Edge</td><td style="border:1px solid">44.17763.1.0</td><td style="border:1px solid;background-color:#f4c7c3">crash</td><td style="border:1px solid;background-color:#f4c7c3">crash</td></tr><tr><td style="border:1px solid">NetBeans</td><td style="border:1px solid">10</td><td style="border:1px solid;background-color:#f4c7c3">crash</td><td style="border:1px solid;background-color:#f4c7c3">crash</td></tr><tr><td style="border:1px solid">Firefox</td><td style="border:1px solid">64.0.2</td><td style="border:1px solid;background-color:#f4c7c3">crash</td><td style="border:1px solid;background-color:#f4c7c3">crash</td></tr><tr><td style="border:1px solid">Notepad</td><td style="border:1px solid">1809</td><td style="border:1px solid;background-color:#f4c7c3">crash</td><td style="border:1px solid;background-color:#b7e1cd">ok</td></tr><tr><td style="border:1px solid">Paint</td><td style="border:1px solid">1809</td><td style="border:1px solid;background-color:#f4c7c3">crash</td><td style="border:1px solid;background-color:#f4c7c3">crash</td></tr><tr><td style="border:1px solid">Paint Shop Pro 2019</td><td style="border:1px solid">21.1</td><td style="border:1px solid;background-color:#f4c7c3">crash</td><td style="border:1px solid;background-color:#f4c7c3">crash</td></tr><tr><td style="border:1px solid">Powerpoint</td><td style="border:1px solid">1901</td><td style="border:1px solid;background-color:#f4c7c3">crash</td><td style="border:1px solid;background-color:#b7e1cd">ok</td></tr><tr><td style="border:1px solid">Bitvise SSH</td><td style="border:1px solid">8.23</td><td style="border:1px solid;background-color:#f4c7c3">crash</td><td style="border:1px solid;background-color:#f4c7c3">crash</td></tr><tr><td style="border:1px solid">Solitaire</td><td style="border:1px solid">4.3.2112.0</td><td style="border:1px solid;background-color:#f4c7c3">crash</td><td style="border:1px solid;background-color:#f4c7c3">crash</td></tr><tr><td style="border:1px solid">Putty</td><td style="border:1px solid">0.70</td><td style="border:1px solid;background-color:#fce8b2">freeze</td><td style="border:1px solid;background-color:#fce8b2">freeze</td></tr><tr><td style="border:1px solid">VS Community 2017</td><td style="border:1px solid">15.9.5</td><td style="border:1px solid;background-color:#f4c7c3">crash</td><td style="border:1px solid;background-color:#f4c7c3">crash</td></tr><tr><td style="border:1px solid">WinAmp 5.8</td><td style="border:1px solid">5.8 Build 3660</td><td style="border:1px solid;background-color:#f4c7c3">crash</td><td style="border:1px solid;background-color:#b7e1cd">ok</td></tr><tr><td style="border:1px solid">Word</td><td style="border:1px solid">1901</td><td style="border:1px solid;background-color:#f4c7c3">crash</td><td style="border:1px solid;background-color:#b7e1cd">ok</td></tr><tr><td style="border:1px solid">Wordpad</td><td style="border:1px solid">1809</td><td style="border:1px solid;background-color:#f4c7c3">crash</td><td style="border:1px solid;background-color:#f4c7c3">crash</td></tr><tr><td style="border:1px solid">WS_FTP</td><td style="border:1px solid">12.7.0.1903</td><td style="border:1px solid;background-color:#f4c7c3">crash</td><td style="border:1px solid;background-color:#f4c7c3">crash</td></tr></tbody></table>

**Table 1:** The results of replicating the original NT Fuzz Report on Windows 10. After 19 years, very few applications properly handle malformed window messages.

### A Bug in Windows?

Unfortunately our curiosity got the better of us and we had to make one exception. One common problem seemed to plague multiple unrelated applications. Some debugging showed the responsible message was [`WM_DEVICECHANGE`](https://docs.microsoft.com/en-us/windows/desktop/devio/wm-devicechange). When the fuzzer sent that message, it would even crash the simplest application possible — the official [Windows API HelloWorld Sample](https://docs.microsoft.com/en-us/windows/desktop/learnwin32/your-first-windows-program) (Figure 3).

![WinDbg showing an access violation inside wow64win.dll's whcbfnINDEVICECHANGE function while debugging a crashed 32-bit HelloWorld.exe](../../assets/posts/fuzzing-in-the-year-2000/ceb52c5c986b96a43ff0b1d5df43c88a.png)

***Figure 3:** A 32-bit `HelloWorld.exe` crashes when faced with the window message fuzzer. This shouldn’t happen since the program is so simple. The implication is that the issue is somewhere in Windows.*

Using the HelloWorld sample we quickly realized that the problem only affects 32-bit applications, not 64-bit applications. Some rapid debugging revealed that the crash is in [wow64win.dll, the 32-to-64-bit compatibility layer](https://docs.microsoft.com/en-us/windows/desktop/winprog64/wow64-implementation-details). My quick (and possibly wrong) analysis of the problem shows that the `wow64win.dll!whcbfnINDEVICECHANGE` function will treat wParam as a pointer to a [`DEV_BROADCAST_HANDLE64`](https://learn.microsoft.com/en-us/windows/win32/api/dbt/ns-dbt-dev_broadcast_handle) structure in the the *target* program. The function converts that structure to a `DEV_BROADCAST_HANDLE32` structure for compatibility with 32-bit applications. The crash happens because the `wParam` value generated by the fuzzer points to invalid memory.

Treating `wParam` as a local pointer is a bad idea, although it was probably an intentional design decision to make sure removable device notifications work with legacy 32-bit Windows applications. Regardless, it certainly *feels* wrong that it is possible to crash another application without explicitly debugging it. We reported the issue to MSRC, even though no security boundary was being crossed. They confirmed the bug is not a security issue. We hope to see a fix for this admittedly obscure problem in a future version of Windows.

## Conclusion

Window messages are an under-appreciated and often ignored source of untrusted input to Windows programs. Even 19 years after the first open-source window message fuzzer was deployed, 93% of tested applications still freeze or crash when run against the very same fuzzer. The fact that some applications gracefully handle these malformed inputs is an encouraging sign: it means frameworks and institutional knowledge to avoid these errors exist in some organizations.

There is also much room for improvement in window message fuzzing — the simplest method possible crashes 93% of applications. There may even be examples where window messages travel across a real security boundary. If you explore this area further, we hope you’ll share what you find.
