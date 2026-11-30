---
title: "2017 in review"
description: "What a roller coaster of a year! Well, outside of our office. Inside, 2017 was excellent. We published novel research that advanced – among others – the practices of automated bug discovery, symbolic execution, and binary translation."
type: review
location: company
alsoIn: []
authors: ["Dan Guido"]
date: 2018-03-08
featured: false
---

What a roller coaster of a year! Well, outside of our office. Inside, 2017 was excellent.

We published novel research that advanced – among others – the practices of automated bug discovery, symbolic execution, and binary translation. In the process, we improved many foundational tools that an increasing number of security researchers will come to rely on. We scaled up our work on securing smart contracts and established ourselves as a premiere blockchain security firm. Finally, as in years past, we shared what lessons we could and supported others to do the same.

Whether you’re a client, a long-time follower, or a budding security researcher, thank you for your interest and contribution.

Below, find 12 highlights from 2017; each one is a reason to stick around in 2018.

## Novel research

### Automated bug discovery entered the real world

This field really picked up momentum in 2017. If you weren’t paying close attention, the flurry of developments was easy to miss. That’s why we gave a [tour](/programs/darpa/the-smart-fuzzer-revolution/) of the field’s recent advances at [IT Defense](https://www.it-defense.de/it-defense-2017/programm/), [BSidesLisbon](/programs/darpa/the-smart-fuzzer-revolution/), and [CyCon](https://www.youtube.com/watch?v=m78eJAqlzMk&list=PLtUuPz3a0Gz8dihTzZ-eAuLMHMlmprrpt&index=13).

But ‘unused tools don’t find bugs,’ and many roadblocks still stand in the way of widespread adoption. We’re changing that in the defense industry. We won contracts with [Lockheed Martin](https://news.lockheedmartin.com/2017-04-27-Lockheed-Martin-Contracts-Guardtime-Federal-for-Innovative-Cyber-Technology) and the Department of Defense’s [DIUx](https://www.diux.mil/) to apply and scale our Cyber Reasoning System.

If you’re wondering about the future role of humans in the secure development lifecycle, we [maintain](https://www.youtube.com/watch?v=m78eJAqlzMk&list=PLtUuPz3a0Gz8dihTzZ-eAuLMHMlmprrpt&index=13) that these tools will always require expert operators.

If you’re on a team developing an automated bug discovery tool, you’ll be happy to know that we [ported](https://github.com/trailofbits/cb-multios) the CGC’s Challenge Binaries to Windows, macOS, and Linux. Now you have an objective benchmark for evaluating your tool’s performance.

> Need something to watch this Friday afternoon? How about Dan Guido speaking on the Smart Fuzzer Revolution? [https://t.co/WK2eoXQJms](https://t.co/WK2eoXQJms)
> 
> — 🌵 Tony Towry 🌵 (@anthonytowry) [August 11, 2017](https://twitter.com/anthonytowry/status/896079138317975554?ref_src=twsrc%5Etfw)

### Manticore improved the state of accessible symbolic execution tooling

We [open-sourced](/program-analysis/symbolic-execution/manticore-symbolic-execution-for-humans/) [Manticore](https://github.com/trailofbits/manticore), [to](https://twitter.com/yan/statuses/856565003880714244) [some](https://twitter.com/trailofbits/statuses/856903921381650434) [applause](https://twitter.com/jvanegue/status/856717260836265985) in the community. Manticore is a highly flexible symbolic execution tool, which we rely on for binary analysis and rapid prototyping of new research techniques.

Parts of Manticore underpinned our symbolic execution capabilities in the Cyber Grand Challenge. Since then, it has been an integral component of our research for DARPA’s [LADS](https://www.trailofbits.com/research-and-development/lads/) (Leveraging the Analog Domain for Security) program.

In only one year after Manticore’s public release, we’ve adapted the tool to amplify the abilities of smart contract auditors and contribute to the security of the Ethereum platform. In December, we [explained](/blockchain/videos-from-ethereum-focused-empire-hacking/) how we use Manticore for our work on Ethereum Virtual Machine (EVM) bytecode. When applied to Ethereum, symbolic execution can automatically discover functions in a compiled contract, generate transactions to trigger contract states, and check for failure states.

> Total preps to [@dguido](https://twitter.com/dguido?ref_src=twsrc%5Etfw) [@alexsotirov](https://twitter.com/alexsotirov?ref_src=twsrc%5Etfw) and the whole ToB team for releasing many of their useful program analysis tools as open source [https://t.co/meXSdanWoD](https://t.co/meXSdanWoD)
> 
> — Julien Vanegue (@jvanegue) [April 25, 2017](https://twitter.com/jvanegue/status/856717260836265985?ref_src=twsrc%5Etfw)

### McSema 2.0 brought us closer to treating binaries like source code

In early 2017, we decided to give McSema [a fresh coat of paint](/program-analysis/reverse-engineering/mcsema-im-liftin-it/). We cleaned up the code, and made it more portable and easier to install. It ran faster. The code it produced was better. But we knew we could push it further.

Since we released McSema four years ago, programs have adopted modern x86 features at an increasing rate, and our lifting goals have expanded to include AArch64, the architecture used by modern smartphones.

So, we made a series of [major enhancements](/compilers/heavy-lifting-with-mcsema-2-0/). For example, we completely separated the instruction semantics from the control flow recovery and created [Remill](https://github.com/trailofbits/remill). McSema is now a client that uses the Remill library for binary lifting. To borrow an analogy, McSema is to Remill as Clang is to LLVM. If you want access to lifting capabilities in your own app, you should use Remill.

Next, we demonstrated a series of use cases for McSema, including: [binary patching and modification](https://github.com/trailofbits/mcsema/blob/master/docs/McSemaWalkthrough.md), [symbolic execution with KLEE](https://github.com/trailofbits/mcsema/blob/master/examples/Maze/README.md), and reuse of existing LLVM-based tools (e.g. [libFuzzer](https://github.com/trailofbits/mcsema/blob/master/docs/UsingLibFuzzer.md)).

> The work that the ToB folks are doing with McSema / Remill is \*really\* cool. Binary -> LLVM IR lifting, compilable back to other archs. [https://t.co/oATeOx1XGG](https://t.co/oATeOx1XGG)
> 
> — Nick Mooney (@wellhydrated) [January 24, 2018](https://twitter.com/wellhydrated/status/956221736923484161?ref_src=twsrc%5Etfw)

## Foundational Tools

### Ethereum’s foundation firmed up

In response to the surge of interest in Ethereum smart contracts and blockchain technology, we launched [new services](https://www.trailofbits.com/services/blockchain-security/) and created tools that offer verifiable security gains to the community. We [adapted](https://github.com/trailofbits/manticore/releases/tag/0.1.6) Manticore into an industry-leading security tool, and developed a suite of additional tools that help others write more secure smart contracts.

In a short period of time, we’ve become one of the industry’s most trusted providers of audits, tools, and best practices for securing smart contracts and their adjacent technologies. We’ve secured token launches, decentralized apps, and entire blockchain platforms. See our public reports for [RSK](https://www.trailofbits.com/reports/RSKj.pdf) and DappHub’s [Sai](https://www.trailofbits.com/reports/sai.pdf).

We focused the year’s [final Empire Hacking meetup](/blockchain/videos-from-ethereum-focused-empire-hacking/) on how to write secure smart contracts, and hack them. Two of the six speakers came from our team. In November, we were the first to [finish](/blockchain/hands-on-the-ethernaut-ctf/) Zeppelin’s Ethereum CTF, Ethernaut.

We became the first information security company to join the [Enterprise Ethereum Alliance (EEA)](/company/trail-of-bits-joins-the-enterprise-ethereum-alliance/), the world’s largest open source blockchain initiative. As one of the industry’s top smart contract auditors, we’re excited to contribute our unparalleled expertise and unique toolset to the EEA’s working groups.

> Props to [@EmpireHacking](https://twitter.com/EmpireHacking?ref_src=twsrc%5Etfw) & [@trailofbits](https://twitter.com/trailofbits?ref_src=twsrc%5Etfw) for hosting a full night of top shelf [#Ethereum](https://twitter.com/hashtag/Ethereum?src=hash&ref_src=twsrc%5Etfw) security talks. Clearly, I won best talk title. [pic.twitter.com/zotH6Xl9s0](https://t.co/zotH6Xl9s0)
> 
> — Amber (@AmberBaldet) [December 13, 2017](https://twitter.com/AmberBaldet/status/940988414576480262?ref_src=twsrc%5Etfw)

### osquery expanded its reach and abilities

Following our [port](/company/windows-network-security-now-easier-with-osquery/) of Facebook’s open source endpoint instrumentation and monitoring agent to Windows in 2016, we’ve continued to contribute to osquery’s development and adoption.

We made [foundational enhancements](https://github.com/facebook/osquery/pull/3492) that increased the framework’s raw capabilities. Adding auditd-based file integrity monitoring required a redesign from the ground up. As a result, end users get better performance, no fake or broken events, and new file integrity monitoring.

Among numerous [other](https://github.com/facebook/osquery/issues?utf8=%E2%9C%93&q=mike+myers+is%3Aclosed) [improvements](https://github.com/facebook/osquery/issues?utf8=%E2%9C%93&q=GarretReece+is%3Aclosed), we showed how osquery can find notable industry issues like the [CCleaner malware](/vulnerabilities/exploits/tracking-a-stolen-code-signing-certificate-with-osquery/), and contributed [the features](https://github.com/facebook/osquery/issues?utf8=%E2%9C%93&q=alessandrogario+is%3Aclosed) needed to detect them. For additions that aren’t native operating system functions, we’ve [created](/systems/announcing-the-trail-of-bits-osquery-extension-repository/) a maintained [repository](https://github.com/trailofbits/osquery-extensions) of osquery extensions.

In an effort to promote osquery’s long-term success, we shared the [experiences](/systems/how-are-teams-currently-using-osquery/), [pains](/systems/osquery-pain-points/) and wishes of users at five major tech firms. We hope the findings will help the community to chart a course forward, and help the undecided to determine if and how to deploy osquery in their companies.

> I've known [@dguido](https://twitter.com/dguido?ref_src=twsrc%5Etfw) and the [@trailofbits](https://twitter.com/trailofbits?ref_src=twsrc%5Etfw) crew for a long time and I absolutely love this blog series that they're doing on the [@osquery](https://twitter.com/osquery?ref_src=twsrc%5Etfw) community. I can't wait to read the rest of their articles! [https://t.co/JcYlcZuMZ8](https://t.co/JcYlcZuMZ8)
> 
> — Mike Arpaia (@mikearpaia) [November 9, 2017](https://twitter.com/mikearpaia/status/928638474651078656?ref_src=twsrc%5Etfw)

### iVerify satisfied a fundamental need for iPhone users

We [released](/company/ios-jailbreak-detection-toolkit-now-available/) iVerify, an App-Store-compatible library of the most comprehensive iOS jailbreak checks in the industry. The checks are maintained by our team of experts; some of the world’s foremost authorities in iOS security internals.

App developers deserve to know when their apps are installed on jailbroken phones. However, ineffective jailbreak detection can be worse than no jailbreak detection at all.

iVerify detects jailbreaks on iOS 10 and 11 right now. We’re committed to updating the library as new versions of iOS are released, and as more effective checks capable of finding known and unknown jailbreaks are developed.

> iOS jailbreak detection toolkit now available [https://t.co/23zV3WY5hO](https://t.co/23zV3WY5hO) [pic.twitter.com/WYKWh2oc1B](https://t.co/WYKWh2oc1B)
> 
> — Trail of Bits (@trailofbits) [October 12, 2017](https://twitter.com/trailofbits/status/918443762816299008?ref_src=twsrc%5Etfw)

### Algo brought self-hosted VPN services to the masses

In late 2016, we released our self-hosted personal VPN server. [Algo](https://github.com/trailofbits/algo) is designed for ease of deployment and security, it relies on only modern protocols and ciphers, it includes only the minimal software you need, and it’s free.

Then, in 2017, interest in protecting one’s online activity exploded. We can’t bring ourselves to thank the FCC for relaxing ISP commercialization rules, but we are glad that more people are putting more thought into their digital privacy.

And yes, we are very grateful to:

-   The 70 Github contributors who racked up 704 contributions to Algo’s core.
-   Motherboard for its [endorsement](https://motherboard.vice.com/en_us/article/d3devm/motherboard-guide-to-not-getting-hacked-online-safety-guide).
-   [The](https://twitter.com/nickmil/status/942106899897446400) [many](https://twitter.com/Centurion/status/896556124228341760) [users](https://twitter.com/lennyzeltser/status/926162749201244160) [who’ve](https://twitter.com/qwertyoruiopz/status/930429094327709696) [recommended](https://twitter.com/bartongellman/status/920296895876141056) it to their followers.
-   The organizations that referenced or promoted Algo, including: [Github](https://twitter.com/AlgoVPN/status/921468974763737089), [Radical Networks](https://twitter.com/RadNetworks/status/917757330967662598), [Stonybrook University](https://twitter.com/polychronakis/status/912891833205821441), [DC Legal Hackers](https://twitter.com/marasawr/status/896107079261331456), [Georgian Partners podcast](https://georgianpartners.com/the-problem-with-the-tor-network-and-commercial-vpns/), and the [VUC livecast](https://www.youtube.com/watch?v=r_FV-uHYDgs).

We’ll continue to work aggressively toward simplifying and automating Algo’s installation so those who lack the technical expertise to build and maintain their own VPNs aren’t left exposed.

> Before picking a VPN provider/app, make sure you do some research [https://t.co/vuQ0drVZPN](https://t.co/vuQ0drVZPN) – or consider Algo [https://t.co/J145Z8XMsv](https://t.co/J145Z8XMsv)
> 
> — The Register (@TheRegister) [January 27, 2017](https://twitter.com/TheRegister/status/825076303657177088?ref_src=twsrc%5Etfw)

## Learn & Share

### Helped the industry deploy new exploit mitigations

Following our discussions of [Control Flow Integrity](/compilers/lets-talk-about-cfi-clang-edition/) (CFI) and [Control Flow Guard](/compilers/lets-talk-about-cfi-microsoft-edition/) (CFG), we shared [our attempt](/compilers/the-challenges-of-deploying-security-mitigations/) to compare clang’s implementation of CFI against Visual Studio’s Control Flow Guard by applying both to osquery. Instead of a direct comparison, we generated a case study of how seemingly small tradeoffs in security mitigations have serious implications for usability. Our discussion shows developers how to use these mitigations and includes sample programs that showcase the bugs they mitigate.

> A wonderful blog post relating to the ease-of-use / security trade off: [https://t.co/gzSNNHn6eG](https://t.co/gzSNNHn6eG)
> 
> — Chris Valasek (@nudehaberdasher) [February 23, 2017](https://twitter.com/nudehaberdasher/status/834802026261393408?ref_src=twsrc%5Etfw)

Months later, when Microsoft was caught on the wrong end of a ’tradeoff’ with [serious implications](https://bugs.chromium.org/p/project-zero/issues/list?can=1&q=msmpeng) for its users, we applied [AppJailLauncher-rs](https://github.com/trailofbits/appjaillauncher-rs) to Windows Defender on the software giant’s behalf. The result, [Flying Sandbox Monster](https://github.com/trailofbits/flying-sandbox-monster), is the industry’s first sandboxed anti-virus scanner for Windows. We [described](/vulnerabilities/mitigations/microsoft-didnt-sandbox-windows-defender-so-i-did/) the process and results of creating the tool, as well as its Rust-based framework to contain untrustworthy apps in AppContainers.

> Someone finally sandboxed Windows Defender, and well, it's not Microsoft ¯\_(ツ)\_/¯[https://t.co/mO1q0s90tP](https://t.co/mO1q0s90tP)
> 
> — Harvester (@Harvesterify) [August 2, 2017](https://twitter.com/Harvesterify/status/892739279155322882?ref_src=twsrc%5Etfw)

Combining Control Flow Integrity with sandboxing makes for an incredible challenge for attackers. Unfortunately, they’re also a challenge for developers to use! In creating the above materials, we lowered the learning curve for the community.

### Shone a spotlight on Binary Ninja

We think that [Vector35](http://vector35.com/)’s versatile reversing platform doesn’t get the respect it deserves. We worked to help others understand Binary Ninja’s capabilities by:

-   [Describing](/program-analysis/reverse-engineering/breaking-down-binary-ninjas-low-level-il/) the fundamentals of Binary Ninja’s Low Level IL, and how the Python API can be used to interact with it.
-   [Demonstrating](/program-analysis/reverse-engineering/devirtualizing-c-with-binary-ninja/) how to easily develop platform-agnostic tools harnessing the power of Binary Ninja’s LLIL and its dataflow analysis.
-   [Explaining](/program-analysis/reverse-engineering/an-extra-bit-of-analysis-for-clemency/) how we analyzed this year’s DEF CON CTF challenges with our own Binary Ninja [processor module](https://github.com/trailofbits/binjascripts/tree/master/clemency), now available for anyone interested in trying out the challenges.
-   Sharing at [Infiltrate](https://vimeo.com/215511922#t=27m33s) and [Summercon](https://github.com/trailofbits/presentations/tree/master/The%20Spirit%20of%20the%2090s%20is%20Alive%20in%20Brooklyn) how Binary Ninja makes program analysis more accessible and useful.

> Summercon style IL, by [@withzombies](https://twitter.com/withzombies?ref_src=twsrc%5Etfw) and Sophia D'Antoine, showing how to hunt bugs with BinaryNinja [pic.twitter.com/B8UEOL88OT](https://t.co/B8UEOL88OT)
> 
> — Mari0n (@pinkflawd) [June 24, 2017](https://twitter.com/pinkflawd/status/878692193149562880?ref_src=twsrc%5Etfw)

### Sponsored the causes that matter to us

**The next generation.** We care about giving younger people opportunities to learn and develop skills in the industry, so we continued our sponsorship of capture the flag competitions like [UIUC CTF](https://twitter.com/Eric_Hennenfent/statuses/858056041325637632), [HSCTF](https://hsctf.com/), and [CSAW](https://csaw.engineering.nyu.edu/). We contributed both financial support and unique challenges.

**The InfoSec community.** We want to share our research with a larger audience and help others gain access to it, so we sponsored conferences like [GreHack](https://twitter.com/trailofbits/status/913517714517487616), [Infiltrate](/company/april-means-infiltrate/), and [ISSISP](https://twitter.com/trailofbits/status/873249944500658176). We provided both financial support and workshops on new techniques and Manticore.

**The Truth.** We care about getting accurate information out there, so we’re always happy [to sponsor](https://twitter.com/dguido/status/921029378271834113) the industry’s best podcast host: Patrick Gray at [Risky Business](https://risky.biz/). We appreciate his cutting commentary on industry news. Listen to our interviews in episodes [#449](https://risky.biz/RB449/) and [#474](https://risky.biz/RB474/) on exploit mitigations and security engineering, respectively.

> Huge thanks to [@trailofbits](https://twitter.com/trailofbits?ref_src=twsrc%5Etfw) for giving us a bunch of money to run this! [https://t.co/UeNoQlvHsl](https://t.co/UeNoQlvHsl)
> 
> — Eric Hennenfent (@Eric\_Hennenfent) [April 28, 2017](https://twitter.com/Eric_Hennenfent/status/858056041325637632?ref_src=twsrc%5Etfw)

### Advanced the public’s understanding of security

As in years past, when we come across something that would improve the state of security, and it isn’t covered under an NDA, we share it. To that end, we:

-   Published a brand new [archive](https://www.trailofbits.com/research-and-development/published-research/) of all of our public presentations.
-   Contributed our [expertise](https://www.trailofbits.com/research-and-development/cybersecurity-policy/) to policy makers for publications such as [Too Connected to Fail](http://www.belfercenter.org/publication/too-connected-fail) and [Zero Days, Thousands of Nights](https://www.rand.org/pubs/research_reports/RR610.html).
-   Gave talks at [O’Reilly Security](https://conferences.oreilly.com/security/sec-ny/public/schedule/detail/62580), [GreHack](https://github.com/trailofbits/workshops/tree/master/Manticore%20-%20GreHack%202017), and [NYC Python](https://twitter.com/nycpython/statuses/898332521439477760) on symbolic execution research and Manticore.
-   Shared our experiences pushing the limits of program analysis research in [Joy of Pwning](https://github.com/trailofbits/presentations/tree/master/Joy%20of%20Pwning), [The spirit of the 90’s is still alive in Brooklyn](https://github.com/trailofbits/presentations/tree/master/The%20Spirit%20of%20the%2090s%20is%20Alive%20in%20Brooklyn), and [Be a binary rockstar](https://vimeo.com/215511922#t=27m33s).
-   Put our weight behind Ethereum, starting with automated bug finding for the blockchain at [EkoParty](https://www.ekoparty.org/charla.php?id=808).
-   Contextualized the recent advances in automated bug finding at [IT Defense](https://www.it-defense.de/en/it-defense-2017/program/presentations/#c943).

> Really great presentation on symbolic execution by [@markmossberg](https://twitter.com/markmossberg?ref_src=twsrc%5Etfw) at [#OreillySecurity](https://twitter.com/hashtag/OreillySecurity?src=hash&ref_src=twsrc%5Etfw) – making SE an approachable topic to increase its usage
> 
> — Rich Smith (@iodboi) [November 1, 2017](https://twitter.com/iodboi/status/925822025616248838?ref_src=twsrc%5Etfw)

### Grew as a team

This has been another wonderful year for our team. We [expanded](/company/our-team-is-growing/) our numbers. We went to [Infiltrate](/company/april-means-infiltrate/) in Miami and Whistler for company retreats. Josselin [earned](https://twitter.com/aurelsec/status/847138655663788034) his PhD. We [tacked](https://twitter.com/dguido/status/850386278466060288) [on](https://twitter.com/trailofbits/status/850462076627808257) more NOP certifications, and hosted some [wonderful](https://twitter.com/trailofbits/statuses/892170764358742016) [interns](https://twitter.com/csatrpi/statuses/941001414343569408).

Well done, everyone!

## More in store for 2018

This year, we will continue to publish more of our research, advance our commitment to our open source projects, and share more of the tools we’ve developed in-house. Look for more soon about:

-   DIUx – The Department of Defense’s experimental innovation unit [DIUx](https://www.diux.mil/) recently awarded us a seven-figure contract to take our [Cyber Reasoning System](https://www.trailofbits.com/research-and-development/crs/) (CRS) to the next level as part of project [Voltron](http://www.alamoafcea.org/resource/resmgr/lunch_speakers/doc_walker_zachary_082017.pdf).
-   [Blockchain](https://www.trailofbits.com/services/blockchain-security/) – As this area becomes a larger part of our business, expect to see more of our discoveries about the security of smart contracts, the security implications of the Solidity language and the Ethereum Virtual Machine.
-   Open source support – We are taking new projects under our wing ([Google Santa](https://github.com/google/santa), [Google Omaha](https://github.com/google/omaha), and more), in addition to the major contributions we have in the works for [osquery](https://www.trailofbits.com/services/osquery-support/).
-   [iVerify](/company/ios-jailbreak-detection-toolkit-now-available/) – We plan to release a standalone version that allows anyone to check whether their phone has been jailbroken. The service is intended for high-risk users like journalists and activists operating in high threat environments.
-   Algo – We’ll be making it easier to use for those who don’t want to use a terminal.
-   Accessible tooling – We’ll make advanced tools and technologies available to greater numbers of software engineers with new releases of [DeepState](https://github.com/trailofbits/deepstate), Manticore, and fcd-remill.
-   And finally, [Operation Waking Shark](https://www.bloomberg.com/view/articles/2017-12-04/bank-backups-and-space-bitcoins) – Keep an eye out for these team [fleeces](https://twitter.com/youbetyourballs/statuses/938430437524942849) at an upcoming [Empire Hacking](https://www.empirehacking.nyc/).
