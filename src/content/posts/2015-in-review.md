---
title: "2015 In Review"
description: "Now that the new year is upon us, we can look back and take assessment of 2015. The past year saw Trail of Bits continuing our prior work, such as automated vulnerability discovery and remediation, and branching out into new areas, like secure self-hosted video chat. We also increased our community outreach: we advocated against reactionary regulation, supported security-related non-profits, hosted a bi-monthly security meetup in NYC, and more."
type: news
location: company
alsoIn: []
authors: ["Dan Guido"]
date: 2016-01-07
featured: false
---

Now that the new year is upon us, we can look back and take assessment of 2015. The past year saw Trail of Bits continuing our prior work, such as automated vulnerability discovery and remediation, and branching out into new areas, like secure self-hosted video chat. We also increased our community outreach: we advocated against reactionary regulation, supported security-related non-profits, hosted a bi-monthly security meetup in NYC, and more. Here are just some of the ways we helped improve the state of security and privacy in 2015.

## [Participated In DARPA’s Cyber Grand Challenge](/programs/darpa/how-we-fared-in-the-cyber-grand-challenge/)

Find and patch the vulnerabilities in 131 purposely built insecure programs. In 24 hours. Without human intervention. That was the challenge we entered our Cyber Reasoning System (CRS) into. Despite some issues with patching performance, we are very proud of the results; our system identified vulnerabilities in 65 of those programs and rewrote 94 of them to eliminate the bugs. In the coming year we’ll be focusing on adapting our CRS to find and patch vulnerabilities in real software automatically.

> In the future infosec ops will be mostly algorithmic. See [@trailofbits](https://twitter.com/trailofbits) writeup of their CGC[http://t.co/5MsNzsmEqZ](http://t.co/5MsNzsmEqZ)  
> Gibson's ICE come true.
> 
> — iarce (@4Dgifts) [July 17, 2015](https://twitter.com/4Dgifts/status/622173918279897088)

> Prabhakar: shouts out the hard work of [http://t.co/leRWsyaJg5](http://t.co/leRWsyaJg5) entrees (like NYC's [@trailofbits](https://twitter.com/trailofbits)) & how their work assists DARPA [#CSMResearch](https://twitter.com/hashtag/CSMResearch?src=hash)
> 
> — geminiimatt / mateo (@geminiimatt) [October 8, 2015](https://twitter.com/geminiimatt/status/652165576383553536)

## Advocated Against Reactionary Regulation

As worrisome as online attacks are today, we find hasty government regulation just as unsettling. Some proposed expansions to the Wassenaar Arrangement would [hamper](http://www.businessinsider.com/the-wassenaar-arrangement-cyber-weapons-proposal-will-kill-international-security-research-2015-7?r=UK&IR=T) the U.S. cybersecurity industry. That’s why we immediately endorsed the [Coalition for Responsible Cybersecurity’s](http://www.responsiblecybersecurity.org/) mission to ensure that U.S. export control regulations do not negatively impact U.S. cybersecurity effectiveness. [See our comments to the Bureau of Industry and Standards](http://www.regulations.gov/#!documentDetail;D=BIS-2015-0011-0209).

## [Contributed To Cyber Security Awareness Week (CSAW)](/company/why-we-give-so-much-to-csaw/)

[CSAW](https://csaw.engineering.nyu.edu/) holds a special place in our hearts. Many of our team, from the founders to our newest hires, honed their skills on past years’ challenges. This year, we contributed five CTF challenges for the qualifying round: [wyvern](https://github.com/trailofbits/challenges/tree/master/csaw-2015/wyvern), [bricks of gold](https://github.com/trailofbits/challenges/tree/master/csaw-2015/bricksofgold), [sharpturn](https://github.com/trailofbits/challenges/tree/master/csaw-2015/sharpturn), [punchout](https://github.com/trailofbits/challenges/tree/master/csaw-2015/punchout), and “Math aside, we’re all black hats now.” (For teams willing to post helpful writeups, we passed out some stylish Trail of Bits attire.) Finally, we helped to shape the [policy competition](https://csaw.engineering.nyu.edu/policy), which challenged participants to explore the possibility of a national bug bounty.

## [Added 64-bit Support To mcsema](https://github.com/trailofbits/mcsema/pull/35)

Trail of Bits’ [mcsema](https://github.com/trailofbits/mcsema) is an open-source framework for translating x86 and now x86-64 binaries into LLVM bitcode. It enables existing LLVM-based program analysis tools to operate on binary-only software. When we open sourced mcsema, we were hoping the community would respond with fixes, high quality contributions, and bug reports. Our hopes came to fruition when we received an open source contribution to support translation of x86-64 binaries. Many modern applications are compiled for 64-bit architectures like x86-64; and now mcsema can start translating them. We hope to see many more contributions in the new year.

> 64-bit support has been added to mcsema. Thanks Akshay Kumar! [https://t.co/af33Z2zVBw](https://t.co/af33Z2zVBw)
> 
> — Trail of Bits (@trailofbits) [July 9, 2015](https://twitter.com/trailofbits/status/619145936422457344)

## [Launched Bi-Monthly Meetup, Empire Hacking](/company/empire-hacking/)

We created Empire Hacking to serve as a space where the security research community could come together to freely share ideas and discuss the latest developments in security research. Empire Hacking happens bi-monthly in NYC and features talks on current topics in computer security. We are always looking for speakers (a great way to get feedback on your talk and distill your thoughts). Everyone, even journalists, are welcome. Empire Hacking is a free event. If you’d like to attend, please apply on our [meetup.com](http://www.meetup.com/Empire-Hacking/) page.

> Loving this turbo talk on OS X Malware! Helpful & Jay Little = hilarious! launchd my new friend. [@empirehacking](https://twitter.com/EmpireHacking) [pic.twitter.com/hpKsDtSmRf](http://t.co/hpKsDtSmRf)
> 
> — geminiimatt / mateo (@geminiimatt) [August 12, 2015](https://twitter.com/geminiimatt/status/631257633345925120)

## [Published First-Ever Guide For Securing Google Apps](/secure-engineering/appsec/how-to-harden-your-google-apps/)

More than five million companies rely on Google Apps to run their critical business functions, like email, document storage, calendaring, and chat. In the wake of the [OPM incident](http://arstechnica.com/security/2015/06/epic-fail-how-opm-hackers-tapped-the-mother-lode-of-espionage-data/), we shared our top recommendations for small businesses who want avoid the worst security problems while expending minimal effort. These are the essential practices that every small business should follow if they use Google Apps.

> Great blog post on hardening Google Apps in your org. [http://t.co/kBcIJoKxu4](http://t.co/kBcIJoKxu4) via [@trailofbits](https://twitter.com/trailofbits)
> 
> — Chad Loder (@chadloder) [July 15, 2015](https://twitter.com/chadloder/status/621375675681734656)

## [Trained Ruby Developers](/vulnerabilities/exploits/introducing-the-rubysec-field-guide/)

Vast, lucrative swathes of the Internet were exposed to attackers when vulnerabilities were discovered in features and common idioms in Ruby. While nearly all large, tested and trusted open-source Ruby projects contained some of these vulnerabilities, few developers were aware of the risks. So, we published our [RubySec Field Guide](https://trailofbits.github.io/rubysec/).

> Hey [#Ruby](https://twitter.com/hashtag/Ruby?src=hash) devs – do yourself a favour and check out [@trailofbits](https://twitter.com/trailofbits) RubySec Field Guide [http://t.co/EBVxEZW8Y1](http://t.co/EBVxEZW8Y1) Great stuff
> 
> — xntrik (@xntrik) [June 16, 2015](https://twitter.com/xntrik/status/610723201878917120)

## [Hosted An Awesome Intern Who Made The Internet Safer](/company/summer-trail-of-bits/)

After she impressed us in the CTF challenges at CSAW 2014, we offered Loren a summer internship. As a self-starter and a quick study, she uncovered and reported vulnerabilities using american fuzzy lop and Microsoft MiniFuzz, found bugs in an NYC tech startup’s software, and presented her findings in a meeting with the company. We’re glad to have her back for her senior year of high school. She’ll be an asset to any college that’s lucky enough to have her.

> Great post on using software fuzzing tools to find bugs. [http://t.co/lwsWfUOWbm](http://t.co/lwsWfUOWbm) via [@trailofbits](https://twitter.com/trailofbits)
> 
> — dodgy\_coder (@dodgy\_coder) [October 3, 2015](https://twitter.com/dodgy_coder/status/650141900125548546)

## [Dragged The CTF Community Closer To Windows Expertise](/vulnerabilities/exploits/closing-the-windows-gap/)

Despite Windows being such an important part of our industry, American CTFs don’t release Windows-based challenges. They all come from Russia. This needs to change. The next crop of security researchers needs more Windows-based challenges and competitions. That’s why we released [AppJailLauncher](https://github.com/trailofbits/AppJailLauncher), a framework for making exploitable Windows challenges, keeping everything secure from griefers, and isolating a Windows TCP service from the rest of the operating system.

## [Lit Up The Flare-On Challenges](/program-analysis/reverse-engineering/flare-on-reversing-challenges-2015/)

From simple password crack-mes to kernel drivers to steganography in images, FireEye’s second annual [Flare-On Challenge](https://www.fireeye.com/blog/threat-research/2015/07/announcing_the_secon.html) had something for everyone (that is, if you were a reverse engineer, malware analyst, or security professional). Their eleven challenges encompassed an array of anti-reversing techniques and formats. We wrote up the four challenges that we took on (six, seven, nine, and eleven), as well the more useful tools and techniques that might help in future challenges.

> Now that's a good write on [#FLAREOn](https://twitter.com/hashtag/FLAREOn?src=hash) by [@trailofbits](https://twitter.com/trailofbits) talks about tools, reversing options and alternative techniques [http://t.co/XK1bd7thOO](http://t.co/XK1bd7thOO)
> 
> — Zubair Ashraf (@zashraf1337) [September 9, 2015](https://twitter.com/zashraf1337/status/641604443490926597)

## [Opened Sourced Our Self-Hosted Video Chat](/secure-engineering/appsec/self-hosted-video-chat-with-tuber/)

‘Tuber’ is everything your team needs for secure video chat. It touts all the standard features you expect from Google Hangouts -like buttons to mute audio and turn off video selectively- and it’s engineered to work flawlessly on a corporate LAN with low latency and CPU usage. If you need video conferencing that doesn’t rely on any third-party services, you should [check out Tuber](https://github.com/trailofbits/tubertc).

> Happy to see people developing decentralized, self-hosted solutions; not relying on silos. Thanks [@trailofbits](https://twitter.com/trailofbits)! [https://t.co/CcP6OEDX9l](https://t.co/CcP6OEDX9l)
> 
> — Tom Ritter (@TomRittervg) [December 15, 2015](https://twitter.com/TomRittervg/status/676760010349666305)

## [Financially Supported Let’s Encrypt](/company/lets-encrypt-the-internet/)

We sponsored Let’s Encrypt, the free, automated, and open Certificate Authority (CA) that went into public beta on December 3. With so much room for improvement in the CA space, Let’s Encrypt offers a refreshing, promising vision of [encrypting the web](http://www.wired.com/2014/04/https/). We believe this will significantly improve HTTPS adoption, ensuring everyone benefits from a more secure Internet. That’s precisely why we’re supporting this initiative with a large (for us) donation and we hope you’ll [join us in sponsoring Let’s Encrypt](https://letsencrypt.org/become-a-sponsor/).

> Thanks to [@trailofbits](https://twitter.com/trailofbits) for sponsoring Let's Encrypt!
> 
> — Let's Encrypt (@letsencrypt) [January 5, 2016](https://twitter.com/letsencrypt/status/684396942101594112)

## [Sponsored Six Academic Events](/company/education-initiative-spotlight-build-it-break-it/)

We are proud of our roots in academia and research, and we believe it’s important to [promote cybersecurity education](/company/education-initiative-spotlight-build-it-break-it/) for [all students](/company/nyu-womens-cybersecurity-symposium/). This year, we sponsored and contributed to these events that sought to motivate and educate students of every academic level:

-   [EasyCTF](http://easyctf.com/)
-   [HSCTF](http://hsctf.com/)
-   [Build it Break it](https://www.builditbreakit.org/)
-   [CSAW CTF](https://csaw.engineering.nyu.edu/)
-   [CSAW Policy](https://csaw.engineering.nyu.edu/policy)
-   [CSAW Summer Program for Women](http://csawgirls.isis.poly.edu/)

## Looking Ahead

We have many exciting things planned for 2016. More of our automated vulnerability discovery and remediation technology is going to be open sourced. Ryan Stortz will be speaking at [INFILTRATE 2016](http://infiltratecon.org/speakers.html) on Swift reverse engineering, and his talk will be complemented with a blog post and whitepaper. We will also be releasing a new specialized fuzzer that we have used on several engagements. To continue community outreach, we will host an LLVM hackathon to create new program analysis tools and contribute changes back to the LLVM project. And last but not least, expect a makeover of the Trail of Bits website.
