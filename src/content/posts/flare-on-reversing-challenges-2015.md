---
title: "Flare-On Reversing Challenges 2015"
description: "This summer FireEye’s FLARE team hosted its second annual Flare-On Challenge targeting reverse engineers, malware analysts, and security professionals. In total, there were eleven challenges, each using different anti-reversing techniques and each in different formats. For example, challenges ranged from simple password crack-mes to kernel drivers to stego in images."
type: post
location: program-analysis/reverse-engineering
alsoIn: [vulnerabilities/exploits]
authors: ["Sophia D'Antoine"]
date: 2015-09-09
featured: false
---

This summer FireEye’s FLARE team hosted its second annual [Flare-On Challenge](https://www.fireeye.com/blog/threat-research/2015/07/announcing_the_secon.html) targeting reverse engineers, malware analysts, and security professionals. In total, there were eleven challenges, each using different anti-reversing techniques and each in different formats. For example, challenges ranged from simple password crack-mes to kernel drivers to stego in images.

This blogpost will highlight four of the eleven challenges (specifically 6, 7, 9, and 11) that we found most interesting as well as some of the more useful tools and materials that would help for future challenges like these.

## Challenge Six

-   Summary: Challenge Six was an obfuscated Android App crack-me which took and verified your input
-   Techniques Used: Remote Android debugging, IDAPython

The novelty of this level was that it wasn’t a Windows binary (the majority of the challenges targeted the Windows platform; clearly looking for some Windows reversers ;\] ) and it required knowledge of ARM reversing.

At the heart of this level was the ARM shared object library that contained the algorithm for checking the key. Launching the app on either your spare Android malware designated phone or emulator, we see this screen:

![Challenge Six Android app initial screen](../../assets/posts/flare-on-reversing-challenges-2015/a9459113bc342ae1c0d40373ea46bd0d-hu-a376497d2a864317.webp)

Taking a stab at gambling, we try entering “password”. No luck.

![Android app rejecting the password guess “password”](../../assets/posts/flare-on-reversing-challenges-2015/3a2fe042a6f1d63c4ce1aeeb458bf147-hu-dbea3a3d4337aa5a.webp)

Opening it in IDA (if you did this first without running it… you’re in good company) we see that the important part of the library is the compare.

![IDA Pro view of the password compare function](../../assets/posts/flare-on-reversing-challenges-2015/e267ac6e902ff890006b19f79f47c560-hu-91a9e79701366702.webp)

Tracing this compare backwards we find the function which generates the expected input value. All we need to do is statically reverse this. The main part of this decryption function is the factorization of the encrypted password stored in the binary.

The logic from this function can be ported into Python along with the encrypted string. Using IDAPython to extract the necessary data from the binary makes this process a lot easier. For those who have never used IDAPython, the script is included below.

![Main IDAPython Script](../../assets/posts/flare-on-reversing-challenges-2015/d9bc813e61cd287d82c37680d6907d53-hu-bcd4e69507f08613.webp)

*Main IDAPython Script*

The above logic was exfiltrated from the obfuscated binary through static reversing. IDAPython helped with carving out the right data segments from the app.

![IDAPython script to dump prime index map](../../assets/posts/flare-on-reversing-challenges-2015/436b44a997b311d5afb0ca37d316a36a-hu-707f8a7c3c81c45c.webp)

*IDAPython script to dump prime index map*

![IDAPython script to dump “rounds”](../../assets/posts/flare-on-reversing-challenges-2015/fed2be8f1980a5969b1009d1d2807939-hu-329de74f2ff627fb.webp)

*IDAPython script to dump “rounds”*

Running the final Python script to decrypt the string prints the intended password.

`Should_have_g0ne_to_tashi_$tation@flare-on.com`

![Android app accepting the decrypted password](../../assets/posts/flare-on-reversing-challenges-2015/b96c19bac99013e7c6707d489dfefc5a-hu-4475c4dc2317197.webp)

### Tangents

Aside from reversing statically, remote debugging can also be done with gdbserver.py to either attach to the app running on a phone or attach to an emulated android server.

A breakpoint can be then set at the compare and the decrypted flag read out of the debugger. To do this, extract android apk, setup android debugging environment and break at the calls to the shared, obfuscated object.

There are a few good resources online which show how to setup a remote gdb environment on android. Specifically, a few useful resources can be found at the bottom of this post.

## Challenge Seven: YUSoMeta

-   Summary: Challenge 7 was an obfuscated .NET application that verified a user-supplied password.
-   Techniques Used: .NET deobfuscation, Windbg special breakpoints

Challenge 7, YUSoMeta, was a .NET Portable Executable format application. Like every good reverser, we load the .NET application into IDA Pro.

Glancing at the Functions window reveals quite a few peculiarly named methods. Many of the classes and class field names do not consist of exclusively ASCII characters (as exhibited by “normal” .NET applications). This suggests the presence of obfuscation.

![IDA Pro Functions window showing obfuscated method names](../../assets/posts/flare-on-reversing-challenges-2015/56b5e2024be6b5c867b497a2d9292aa8-hu-8beed95b4019bdca.webp)

Opening the application in a hex editor (our particular choice is [HxD](http://mh-nexus.de/en/hxd/)), we find an interesting string: “Powered by SmartAssembly 6.9.0.114”.

![Hex editor showing the SmartAssembly obfuscator string](../../assets/posts/flare-on-reversing-challenges-2015/33265ef14c5959ff10a8b6e10fbd896e-hu-6f290e64e54ec903.webp)

SmartAssembly is an obfuscator (much like Trail of Bits’ [MAST](/compilers/remastering-applications-by-obfuscating-during-compilation/)) for .NET applications. Luckily, [de4dot](http://de4dot.com/) is a tool to deobfuscate SmartAssembly protected applications. Deobfuscated, tools such as .NET Reflector can decompile the Common Intermediate Language (CIL) assembly back into C#. Using this, we find a password verification function.

![Decompiled password verification function in .NET Reflector](../../assets/posts/flare-on-reversing-challenges-2015/01bc69ef88b0e52e52cbd000148e7524-hu-10ca419dddf4c5ca.webp)

The challenge captures the password obtained by user input and compares it to the expected password as generated by a series of somewhat complex operations. The easiest way to obtain the expected password is to use Windbg.

First, we setup Windbg by loading the [SOS debugging extensions](https://msdn.microsoft.com/en-us/library/bb190764.aspx) to introspect managed programs (aka .NET applications).

![In Windbg](../../assets/posts/flare-on-reversing-challenges-2015/6834a9853bac985cb36cab861aad1278-hu-33d5d0c065e22aa1.webp)

*In Windbg*

Second, we need to set up the symbols path to obtain debugging symbols.

![In Windbg](../../assets/posts/flare-on-reversing-challenges-2015/163c811e9f05ab06357f6b2fd0ff328b-hu-753c85cc9488734a.webp)

*In Windbg*

Afterwards, we set a breakpoint on the string equality comparison function, System.String.op\_Equality in mscorlib.dll. Note: we run the !name2ee twice because !name2ee always fails on the first issuance.

![In Windbg](../../assets/posts/flare-on-reversing-challenges-2015/faf297ca2312e4668c6ed3a9a355bb0c-hu-1a3e032be91fc13a.webp)

*In Windbg*

Upon breaking, we examine the stack objects using !dumpstackobjects. The password used to extract the key should be on the .NET stack.

![In Windbg](../../assets/posts/flare-on-reversing-challenges-2015/5af6cabf01392a6ea8aa449ffb5cedec-hu-86812fd367d09036.webp)

*In Windbg*

![Decoded Challenge Seven password](../../assets/posts/flare-on-reversing-challenges-2015/0e3094bf14c354e1eb8da63273a9307a-hu-7018797ce1c0c19e.webp)

## Challenge Nine: you\_are\_very\_good\_at\_this

-   Summary: Challenge 9 was an obfuscated command line password checking application
-   Techniques Used: Intel PIN, Windbg, Python, IDA Pro

Challenge 9, you\_are\_very\_good\_at\_this, was a x86 Portable Executable command line application that took an argument and verified it against the expected password – a basic crack-me.

![Challenge Nine command line crack-me](../../assets/posts/flare-on-reversing-challenges-2015/4f7c4f08d30cae6313ccf02c7004d242-hu-168bb4b2c217d6f.webp)

Like all good reversers, we immediately open the application in IDA Pro, which, revealed an enormous wall of obfuscated code – clearly dynamic analysis is the way to go.

![IDA Pro view of the obfuscated Challenge Nine code](../../assets/posts/flare-on-reversing-challenges-2015/3583182b4345d5af998f47ef53141f72-hu-80e72163d54bcc0e.webp)

To us, there are two clear ways of solving this challenge. The first uses pintool, the second, Windbg.

### First Solution: Pin

We know that the crack-me is checking the command line input somehow, character by character, through mass amounts of operations. Luckily for us, we don’t really need to know more than that.

Using a simple instruction count Pintool (inscount0.cpp from Pin’s tutorial works perfectly) , we can count the instructions executed to check our input and determine whether it failed on the 1st character or failed on the nth character. This allows us to, byte by byte, brute force the password.

![Pintool instruction count output](../../assets/posts/flare-on-reversing-challenges-2015/bc6c514f90dfef6c8f063936190ab445-hu-9156a026b16f61c0.webp)

It is apparent that there are more instructions executed in the second case, where the nth character is incorrect and exit() isn’t called until later in the execution of the program. We can use this knowledge to determine that the first n-1 characters are correct inputs.

![Instruction count comparison between correct and incorrect characters](../../assets/posts/flare-on-reversing-challenges-2015/4ecc6d63f5ea886c698d0b9c139b80a5-hu-c967bf4db2989463.webp)

Using Python, we script the pintool to give us the instruction count of the binary’s execution using every possible printable character for the first character of the password.

![Python Pseudocode](../../assets/posts/flare-on-reversing-challenges-2015/cb9ae4ba763551c3782a53c71d76f7a5-hu-6d10c03002b9d69b.webp)

*Python Pseudocode*

Doing this, all inputs give us the same instruction count result except for the input containing the correct first character. This is because the correct character is the only one which passes the application’s validator. When this happens, the binary executes additional instructions that aren’t otherwise run.

Now we know one character, we add a for loop to our script to check for an outlier, and do the same thing for every character of the password… successfully leaking the password!

Last year, Flare-on Challenge 6 was also solvable in this exact way, thanks @gaasedelen for [his detailed writeup](http://gaasedelen.blogspot.com/2014/09/solving-fireeyes-flare-on-six-via-side.html) on this.

### Second Solution: Windbg/Python/IDA Pro

To solve this challenge the old fashioned way, we launch WinDbg and set a breakpoint on kernel32!ReadFile. We trace the kernel32!ReadFile caller and manually deobfuscate the password checking loop by cross-analyzing in IDA Pro.

The password checking loop uses a CMPXCHG instruction to compare the characters of the user supplied password and the expected password.

![CMPXCHG instruction in the password checking loop](../../assets/posts/flare-on-reversing-challenges-2015/d5c8150f9fe979929ac883a0bb2cf7ea-hu-ac091626ecdbad35.webp)

We determined the registers of interest are the AL and BL registers. Tracing the dataflow for the registers of interest reveals that the AL register encounters some transformations, as a function of CL and AH, but ultimately derives from the user supplied buffer. This implies that the BL register contains the transformed character of the expected password.

Fortunately, we are able to precisely breakpoint at an instruction in the password verification loop and extract the necessary register values (namely the BL, CL, and AH registers) to decode the actual password.

![In Windbg](../../assets/posts/flare-on-reversing-challenges-2015/7fc4fecd2d02f4a6449b12459a29148f-hu-1c19cbf341b303c3.webp)

*In Windbg*

To decode the expected password, we take the printed BL, CL, and AH register values for each “character round” and implemented a Python function to reverse the XOR/ROL transformation done on AL.

![Python Pseudocode](../../assets/posts/flare-on-reversing-challenges-2015/0d1b2dcf79860633c0a2dc7fc576d58e-hu-57414253e57fc5.webp)

*Python Pseudocode*

We unearth the key by joining the output of ror\_xor for each “character round”.

![Decoded Challenge Nine password](../../assets/posts/flare-on-reversing-challenges-2015/5add38bb60114545fee198ecae11ac15-hu-73692ab260ada992.webp)

## Challenge Eleven: CryptoGraph

-   Summary: Challenge Eleven was an encrypted jpeg image using the rc5 algorithm and an obfuscated key. It turned out to be a solid ‘reversing’ challenge.
-   Techniques Used: RC5 Crypto Algorithm, Windbg, Resource segment carving

The final challenge. Challenge Eleven, CryptoGraph.exe, was a command line binary which, when no arguments were passed, created a junk jpeg file on the system. Looking closer, we see that the binary does accept one command line argument. However, when any number is passed, the binary loops ‘forever’.

![CryptoGraph.exe command line output](../../assets/posts/flare-on-reversing-challenges-2015/e5cebec243f812d39e13c52f3867b1ec-hu-d74408fd50e5d79b.webp)

Opening the binary in IDA Pro, we assume that the flag will somehow appear in a properly created image. This means we start reversing by tracing up the calls from “WriteFile.”

![IDA Pro trace of the WriteFile calls](../../assets/posts/flare-on-reversing-challenges-2015/7dab1769cb81d97549afdfd532035536-hu-d7a9c7b1ea3ce98b.webp)

A few functions up we realize that the resource #124 is being loaded, decrypted and saved as this image file.

![Resource #124 being loaded and decrypted](../../assets/posts/flare-on-reversing-challenges-2015/74dd7253d65f49e0e4b15eee31e05789-hu-21a151b5551a95e0.webp)

The decrypted algorithm is easily identifiable as RC5 through Google. The first result is the Kaspersky report on the Equation Group and their use of RC5/6.

![Kaspersky report on the Equation Group’s use of RC5/6](../../assets/posts/flare-on-reversing-challenges-2015/58af2e79076a3583ca45da683a3d4cfc-hu-e22ddf94c84fb549.webp)

Now all we need is the RC5 decryption key. Unlucky for us, the key is of length 16 bytes and cannot be easily brute forced. However, reversing further, we realize that the key is the result of two distinct RC5 decryption stages.

The first decryption is indexed into using a random index byte between 0x0 and 0xf. This creates an 8 byte key.

This key is then used in another RC5 decryption which actually takes the encrypted source (Resource\_122) at an offset, a number which is the function of the same random index byte. This second stage, decrypts only 16 bytes, the 16 byte RC5 key needed for the encrypted jpeg, Resource\_124.

![Diagram showing the different decryption stages](../../assets/posts/flare-on-reversing-challenges-2015/b6f74aa52f7b4094a088d4a93a60bd32-hu-5fee28955d717209.webp)

*Diagram showing the different decryption stages*

Breaking in Windbg, we realize that the decryption of Resource\_121 is what is causing the program to seemingly loop forever. In fact, the loops, which run from 0x0 to 0x20, are getting exponentially longer to execute each iteration.

Given the RC5 key length and the algorithm used for indexing into the decrypted Resource\_121 which gives us this RC5 key, we determine that only one section of the resource is necessary.

![Indexing Algorithm](../../assets/posts/flare-on-reversing-challenges-2015/3abfb1bc26c2afe9b9842f74d721aa01-hu-249136937f5ff752.webp)

*Indexing Algorithm*

Decrypting only the relevant bits of Resource\_121 reduces the execution time significantly.  
The indexing algorithm, which is not entirely deterministic, can, at max, index into the first 784 bytes of the decrypted resource.

Because each loop decrypts 48 bytes (hardcoded as an argument passed to the decrypt function), we need to let the main decryption loop run past 0x10 iterations before breaking out of the function.

![Math Used to Calculate Loops Needed](../../assets/posts/flare-on-reversing-challenges-2015/70d0e4f2ba3fd3815bd0328bad89eee2-hu-33fd10e08af55646.webp)

*Math Used to Calculate Loops Needed*

Using Windbg, we break at the loops to stop after the 0x10th iteration. This means only parts of the key Resource\_121 will be decrypted, but thankfully, that’s the only part the 8 byte key needs.

One last thing that needs to be brute forced isa single byte value between 0x0 and 0xf which affects the indexing algorithm. This byte affects the generation of the previously discussed 8 byte key as well as the index into Resource\_122 from which a 16 byte key is decrypted.

![Python-Windbg Pseudo Code](../../assets/posts/flare-on-reversing-challenges-2015/048ba0e85e0590feda4be0c5e0208f7a-hu-e8648ea754d21c5f.webp)

*Python-Windbg Pseudo Code*

Scripting this in Windbg ([full script found here](https://gist.github.com/quend/0d651e9c254514ddbdb8)), we let the binary run 0xf times; each time stopping the loops after 0x10 iterations.

On the 0x9 iteration (the magic indexing byte), the correctly decrypted image is saved to a file, and the flag can be read out :\].

![Decrypted CryptoGraph image containing the flag](../../assets/posts/flare-on-reversing-challenges-2015/dc177968035ef5f8d713a7ac36a0c298-hu-918526b02cfcb1d3.webp)

## FIN

Thanks to the FLARE team at FireEye for putting these challenges and successfully forcing me to crack open my Windows VM and learn some new reversing tools. Hope next year’s are just as fun, obscure, and maybe a little harder.

## References, Guides, & Tools

Things that we found useful for the challenges.

-   [Windbg: setting up symbol path](https://msdn.microsoft.com/en-us/library/windows/hardware/ff558829\(v=vs.85\).aspx)
-   [Intel PIN: tutorial](https://software.intel.com/sites/landingpage/pintool/docs/58423/Pin/html/)
-   [Android Remote Debugging: how to setup a gdb server](https://github.com/mapbox/mapbox-gl-native/wiki/Android-debugging-with-remote-GDB)
-   [RC5 Crypto Algorithm: Kaspersky report on the Equation group](https://securelist.com/files/2015/02/Equation_group_questions_and_answers.pdf)
