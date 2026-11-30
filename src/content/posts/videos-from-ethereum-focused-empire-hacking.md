---
title: "Videos from Ethereum-focused Empire Hacking"
description: "On December 12, over 150 attendees learned how to write and hack secure smart contracts at the final Empire Hacking meetup of 2017. Thank you to everyone who came, to our superb speakers, and to Datadog for hosting this meetup at their office."
type: talk
location: blockchain
alsoIn: [company]
authors: ["Dan Guido"]
date: 2017-12-22
featured: false
---

On December 12, over 150 attendees learned how to write and hack secure smart contracts at the final [Empire Hacking](/company/empire-hacking/) meetup of 2017. Thank you to everyone who came, to our superb speakers, and to [Datadog](https://www.datadoghq.com/) for hosting this meetup at their office.

## Watch the presentations again

We believe strongly that the community should share what knowledge it can. That’s why we’re posting these recordings from the event. We hope you find them useful.

### A brief history of smart contract security

[Jon Maurelian](https://twitter.com/maurelian_) of Consensys Diligence reviewed the past, present, and future of Ethereum with an eye for security at each stage.

<iframe src="https://www.youtube-nocookie.com/embed/8LAThtT7euA" title="YouTube video" loading="lazy" allowfullscreen=""></iframe>

Takeaways

-   [Ethereum](http://whatthefuckisethereum.com/) was envisioned as a distributed shared computer for the world. High level languages such as Solidity enable developers to write smart contracts.
-   This shared computer where anyone can execute code comes with a number of inherent security issues. [Delegate calls](https://github.com/trailofbits/not-so-smart-contracts/tree/master/unprotected_function), [reentrancy](https://github.com/trailofbits/not-so-smart-contracts/tree/master/reentrancy), and other idiosyncrasies of Ethereum have been exploited on the public chain for spectacular thefts.
-   Among the most exciting upcoming developments include safer languages like [Viper](https://github.com/ethereum/viper), the promise of on-chain privacy with [zk-SNARKs](https://z.cash/technology/zksnarks.html), and security tooling like [Manticore](https://github.com/trailofbits/manticore) and [KEVM](https://github.com/kframework/evm-semantics).

### A CTF Field Guide for smart contracts

[Sophia D’Antoine](https://twitter.com/Calaquendi44) of Trail of Bits discussed recent Capture the Flag (CTF) competitions that featured Solidity and Ethereum challenges, and the tools required to exploit them.

<iframe src="https://www.youtube-nocookie.com/embed/tI-m44Wcm7s" title="YouTube video" loading="lazy" allowfullscreen=""></iframe>

Takeaways

-   CTFs have started to include Ethereum challenges. If you want to set up your own Ethereum CTF, reference [Sophia’s scripts](https://gist.github.com/quend/b6f7e38e69ee2daf8f5504faaf41c5b0) from CSAW 2017.
-   Become familiar projects from Trail of Bits, like [Manticore](https://github.com/trailofbits/manticore), [Ethersplay](https://github.com/trailofbits/ethersplay), and [Not So Smart Contracts](https://github.com/trailofbits/not-so-smart-contracts) to learn about Ethereum security and compete in CTFs.
-   Integer overflows and reentrancy are common flaws to include in challenges. Review how to discover and exploit these flaws in [write-ups](/blockchain/hands-on-the-ethernaut-ctf/) from past competitions.

### Automatic bug finding for the blockchain

[Mark Mossberg](https://twitter.com/markmossberg) of Trail of Bits explained practical symbolic execution of EVM bytecode with Manticore.

<iframe src="https://www.youtube-nocookie.com/embed/8nuKOWGGtMc" title="YouTube video" loading="lazy" allowfullscreen=""></iframe>

Takeaways

-   [Symbolic execution](https://www.cs.umd.edu/~mwh/se-tutorial/symbolic-exec.pdf) is a program analysis technique that can achieve high code coverage, and has been used to create effective automated bug finding systems.
-   When applied to Ethereum, symbolic execution can automatically discover functions in a contract, generate transactions to trigger contract states, and check for failure states.
-   [Manticore](https://github.com/trailofbits/manticore), an open source program analysis tool, uses symbolic execution to analyze EVM smart contracts.

### Addressing infosec needs with blockchain technology

Paul Makowski introduced [PolySwarm](https://twitter.com/PolySwarm), an upcoming cybersecurity-focused Ethereum token, and explained how it aligns incentives and addresses deficiencies in the threat intelligence industry.

<iframe src="https://www.youtube-nocookie.com/embed/RXFcDh7PN8U" title="YouTube video" loading="lazy" allowfullscreen=""></iframe>

Takeaways

-   The economics of today’s threat intelligence market produce solutions with largely overlapping detection capabilities which result in limited coverage and expose enterprises to innovative threats.
-   Ethereum smart contracts provide a distributed platform for intelligent, programmed market design. They fix the incentives in the threat intelligence space without becoming a middleman.
-   PolySwarm unlocks latent security expertise by removing barriers to participate in tomorrow’s threat-intelligence community. PolySwarm directs this expertise toward the greater good, getting more security experts to create a better collective defense for all.

## Learn more about Empire Hacking

-   Visit our [Empire Hacking website](https://www.empirehacking.nyc/)
-   Apply to join our [Empire Hacking Meetup](https://www.meetup.com/Empire-Hacking/)
-   Join our [Slack](https://empireslacking.herokuapp.com/) community
-   Follow [@EmpireHacking](https://twitter.com/EmpireHacking) on Twitter

## Let’s secure your smart contracts

We’ve become one of the industry’s [most trusted providers](https://www.trailofbits.com/services/blockchain-security/) of audits, tools, and best practices for securing smart contracts and their adjacent technologies. We’ve secured token launches, decentralized apps, and entire blockchain platforms.

[Contact us for help](https://www.trailofbits.com/contact/).
