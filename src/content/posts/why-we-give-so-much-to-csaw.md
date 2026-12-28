---
title: "Why we give so much to CSAW"
description: "In just a couple of weeks, tens of thousands of students and professionals from all over the world will tune in to cheer on their favorite teams in six competitions. If you've been following our blog for some time, you'll know just what we're referring to: Cyber Security Awareness Week (CSAW), the nation's largest student-run cyber security event."
type: news
location: company
alsoIn: [vulnerabilities/exploits]
authors: ["Dan Guido"]
date: 2015-10-30
image: ../../assets/og/why-we-give-so-much-to-csaw.jpg
featured: false
---

In just a couple of weeks, tens of thousands of students and professionals from all over the world will tune in to cheer on their favorite teams in six competitions. If you’ve been following our blog for some time, you’ll know just what we’re referring to: [Cyber Security Awareness Week](https://csaw.engineering.nyu.edu/) (CSAW), the nation’s largest student-run cyber security event. Regardless of how busy we get, we always make time to contribute to the event’s success.

## CSAW holds a special place in our hearts.

We are proud of our roots in academia and research, and we believe it’s important to [promote cyber security education](/company/education-initiative-spotlight-build-it-break-it/) for [all students](/company/nyu-womens-cybersecurity-symposium/). We’ve been involved in CSAW since its inception. Dan and Yan competed as students, and went on to play a central role in the early years. Since then, our employees have contributed to events, particularly CTF challenges; our favorite flavor of CSAW. (Special kudos to Ryan and Sophia for all the time and effort they’ve contributed). In fact, several of our staff competed as students before joining our team. Here’s looking at you, Sophia and Sam. Finally, we feel fortunate to have met our most recent intern, Loren, through the affiliated [CSAW Summer Program for Women](/company/education-initiative-spotlight-csaw-summer-program-for-women/).

Part of what makes the CTF so great is that it incorporates diverse contributions by an array of collaborators. The resulting depth of expertise is hard to match.

## This year, we contributed five CTF challenges for the qualifying round

### wyvern

Participants start with an obfuscated Linux binary asking for input when run (aka a crackme). Heavy obfuscation, using varying degrees of false predicate insertion, code diffusion, and basic block splitting (all possible through LLVM) would make this a leviathan of a static-reversing challenge. Instead, participants had to pursue a dynamic approach, and program analysis tools to brute force the flag. In the process, they learn how to leak which path the program takes by monitoring changes in instruction counts, and how to use tools such as PIN, Angr, or AFL.

### bricks of gold

![Bricks of gold challenge screenshot](../../assets/posts/why-we-give-so-much-to-csaw/db92b78f96d9a7f96a38fc34137c284c-hu-2695c8f1115f03c9.webp)This challenge began with a note of international mystery: “We’ve captured an encrypted file being smuggled into the country. All we know is that they rolled their own custom CBC mode algorithm – it’s probably terrible.” Participants must successfully decrypt the file’s custom XOR-CBC encryption. That lead them to seek the algorithm, the key and the IV. Doing so required knowledge of file headers, cryptography, and brute force. Participants also learn how to examine an encrypted file for low entropy, unencrypted strings, and CBC mode block patterns.

### sharpturn

Participants receive an archive of a broken git repository. They need to fix the corruption and read the files. In fact, there are three corruptions: each one is a single bit off and are all contained in individual source code files. (This [actually happened](http://article.gmane.org/gmane.comp.version-control.git/236238) to Trail of Bits.) Once repaired, the source code files compile into a binary with the answer embedded inside. Participants learn how Git blobs contain versions of repository files that have been prepended with a header and zlib compressed. Git’s versioning provides enough information to rebuild the broken commits. They must dig into the lower-level details of how Git is implemented to write a recovery program.

### punchout

The story opens with three binary blobs taken from IBM System/360 punch cards, and their encrypted data. These cards were encrypted with technology and techniques from 1965, requiring participants to research how security worked in that era. They also encounter ciphers like KW-26, which generated long streams of bits and XOR’d them against the plaintext, and IBM’s use of ebcdic -not ascii- for encoding. The same stream of bits was used to encrypt each blob, and this cryptographic key reuse has a known attack. Participants attack the cipher with “cribs” in a process known as “crib dragging.”

### “math aside, we’re all blackhats now”

Participants must identify the security industry consultant working for the TV show ‘Silicon Valley.’ During its first two seasons, discerning viewers noticed all kinds of props, name dropping, and references to the CTF community, with notable accuracy in its [security-related plot elements](http://www.hbo.com/silicon-valley/episodes/2/16-white-hat-black-hat/synopsis.html). There is no way the show’s producers could have learned all [these references](https://www.youtube.com/watch?v=xDBaPwlpNiw) on their own. Someone had be to feeding them inside information. Who could it be?

[1,367 teams](https://ctf.isis.poly.edu/scoreboard?sort=all) scored at least one point, which already makes the event a resounding success in our books. We’re looking forward to watching the [CTF finalists](https://csaw.engineering.nyu.edu/ctf) duke it out in New York. If you missed the deadlines, you can always [find our old CTF challenges on Github](https://github.com/trailofbits/challenges/tree/master/csaw-2015).

## T-shirt bounty for writeups

![Trail of Bits CSAW t-shirt](../../assets/posts/why-we-give-so-much-to-csaw/938aa94699a5645d525caab9759c1385-hu-9b3df5e96ded7773.webp)

For a few bribable teams willing to share their thought processes, we’re passing out these snazzy t-shirts for posting helpful writeups. We think it’s pretty cool to send these shirts all over the world, including England, Canada, Australia, and Singapore!

Thanks and kudos to:

| **bricks of gold**<br>[negasora](https://github.com/negasora/CTFWriteups/tree/master/CSAW%20Quals%202015/Bricks%20of%20Gold)<br>[team ascii\_overflow](http://www.truedigitalsecurity.com/blog/2015/09/22/csaw-2015-crypto-500-bricks-of-gold-writeup/) | **wyvern**<br>[yrp604](https://gist.github.com/yrp604/e61d4e08b7c13fdd5b63) | **sharpturn**<br>[nandy narwhals](http://nandynarwhals.org/2015/09/21/csaw-2015-sharpturn-forensics-400/)<br>[team K17](https://docs.google.com/document/d/1AhBXtDFHKGy-n9GI7BT1NUq2avS5xb5958NsTgRKtbc/edit)<br>[thehobn](https://github.com/thehobn/sharpturn)<br>[Lense](https://gist.github.com/Lense/0a5cc18f902f855b1a82)<br>[randomProgrammer](https://github.com/randomProgrammer/ctfwriteups/blob/master/CSAW2015%20-%20Sharpturn.md) |
| --- | --- | --- |

## Shaped the Policy competition

[Wassenaar](http://www.businessinsider.com/the-wassenaar-arrangement-cyber-weapons-proposal-will-kill-international-security-research-2015-7?r=UK&IR=T) shone a spotlight on an array of issues we’ve been tackling for years now. We’re big supporters of the [Coalition for Responsible Cybersecurity’s](http://www.businesswire.com/news/home/20150714006318/en/Coalition-Responsible-Cybersecurity-Formed-Prevent-Misguided-Export#.ViFA_BCrQW1) mission to ensure that U.S. export control regulations don’t negatively impact U.S. cybersecurity effectiveness.

So, it seemed only natural that we’d [assist CSAW](http://seclists.org/dailydave/2015/q3/36) with its [policy competition](https://csaw.engineering.nyu.edu/policy). We love the idea of the US Government hosting a bug bounty. We, as a country, could buy a lot of bugs for the billions wasted on junk security. Our topic challenged students to explore this idea and present a workable solution. We were delighted to see an exploration of this topic in the [Army’s Cyber Defense Review](http://www.cyberdefensereview.org/2015/10/23/avrp/) recently.

Submissions were judged by a panel of [experts in the field](https://csaw.engineering.nyu.edu/policy/judges) representing all sides of this contentious question. [The top five teams](https://csaw.engineering.nyu.edu/policy) will present their proposals in-person at CSAW. The top three teams will receive cash prizes and some serious attention from industry experts.

## No more THREADS

After three years of running [THREADS](https://www.trailofbits.com/threads/), we’ve decided to refocus our contribution to CSAW on the competitions. We hope you’ll join us in helping motivate and educate students of every academic level. (If you’re out of your school years and in New York, you might be interested in coming to our [Empire Hacking](/company/empire-hacking/) meetup.)

May the best teams win.
