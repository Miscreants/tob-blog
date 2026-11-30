---
title: "Trail of Bits @ Devcon IV Recap"
description: "We wanted to make up for missing the first three Devcons, so we participated in this year’s event through a number of talks, a panel, and two trainings. For those of you who couldn’t join us, we’ve summarized our contributions below. We hope to see you there next year."
type: talk
location: blockchain
alsoIn: [company]
authors: ["Dan Guido"]
date: 2018-11-16
featured: false
---

We wanted to make up for missing the first three Devcons, so we participated in [this year’s event](https://devcon4.ethereum.org/) through a number of talks, a panel, and two trainings. For those of you who couldn’t join us, we’ve summarized our contributions below. We hope to see you there next year.

## Using Manticore and Symbolic Execution to Find Smart Contract Bugs

In this workshop, Josselin Feist showed how to use Manticore, our open-source symbolic execution engine. Manticore enables developers not only to discover bugs in their code immediately, but also to prove that their code works correctly. Josselin led 120 attendees through a variety of exercises with Manticore. Everyone left with hands-on formal methods that will help them ensure that their smart contracts follow their specifications.

[Get the workshop’s slides and exercises](https://github.com/trailofbits/publications/tree/master/workshops/Using%20Manticore%20and%20Symbolic%20Execution%20to%20Find%20Smart%20Contracts%20Bugs%20-%20Devcon%204)

> Our smart contract security workshop at [@EFDevcon](https://twitter.com/EFDevcon?ref_src=twsrc%5Etfw) has started, and it’s a packed house! At least 120 people learning to verify programs with symbolic execution. Follow along at home here: [https://t.co/l8xa47URen](https://t.co/l8xa47URen) [pic.twitter.com/9nsbhfll20](https://t.co/9nsbhfll20)
> 
> — Trail of Bits (@trailofbits) [October 31, 2018](https://twitter.com/trailofbits/status/1057648478871044102?ref_src=twsrc%5Etfw)

> got to do some vulnerability spotting in smart contracts w/ manticore at the [@trailofbits](https://twitter.com/trailofbits?ref_src=twsrc%5Etfw) [#devcon4](https://twitter.com/hashtag/devcon4?src=hash&ref_src=twsrc%5Etfw) workshop [https://t.co/wziLNK0djH](https://t.co/wziLNK0djH) w00t!
> 
> — Valer (@blankorized) [October 31, 2018](https://twitter.com/blankorized/status/1057731392598171654?ref_src=twsrc%5Etfw)

## Blockchain Autopsies

In this lightning talk, Jay Little recovered and analyzed 30,000 self-destructed contracts, and identified possible attacks hidden among them. 2 million contracts have been created on Ethereum’s mainnet yet few holding any value have been destroyed. These high-signal transactions are difficult to find; many are not available to a fully synchronized Ethereum node. In order to achieve this feat, Jay created new tools that re-process blockchain ledger data, recreate contracts with state, and analyze suspect transactions using traces and heuristics.

![Funnel diagram narrowing 1.8 million Ethereum contracts down to 25 suspect self-destructs by filtering out empty, non-unique, spam, and low-value contracts](../../assets/posts/trail-of-bits-devcon-iv-recap/7cb9f230ca272abd30aad1c99710f86a-hu-32c8b7d4f9d75d4a.webp)

*Filtering deployment mistakes, DoS attacks, and spam to identify suspect self-destructs*

[Get Jay’s slides](https://github.com/trailofbits/publications/tree/master/presentations/Blockchain%20Autopsies%20-%20Analyzing%20Smart%20Contract%20Deaths)

## Current State of Security

In this panel, [Kevin Seagraves](https://twitter.com/captnseagraves) facilitated a discussion about Ethereum’s current security posture. What was the biggest change in Ethereum security in the last year? How is securing smart contracts different from traditional systems? How should we think about the utility of bug bounties? Hear what this panel of experts had to say:

<iframe src="https://www.youtube-nocookie.com/embed/CjQZFeqOgro" title="YouTube video" loading="lazy" allowfullscreen=""></iframe>

> .⁦[@dguido](https://twitter.com/dguido?ref_src=twsrc%5Etfw)⁩ on the over-reliance on bug bounties for smart contract security—you need qualified humans who tell you the breadth of code coverage, types of methodologies, and assess systemic design—not just a list of bugs. Afterward sure, bounty away. [#devcon4](https://twitter.com/hashtag/devcon4?src=hash&ref_src=twsrc%5Etfw) [pic.twitter.com/W1u7GiGKk3](https://t.co/W1u7GiGKk3)
> 
> — Amber ☘️ (@AmberBaldet) [November 1, 2018](https://twitter.com/AmberBaldet/status/1058030843657117696?ref_src=twsrc%5Etfw)

> Security Panel at [#DevconIV](https://twitter.com/hashtag/DevconIV?src=hash&ref_src=twsrc%5Etfw)  
> "Bug bounties are not nearly as effective people think" 👏🏼👏🏼👏🏼[#devcon4](https://twitter.com/hashtag/devcon4?src=hash&ref_src=twsrc%5Etfw) [pic.twitter.com/0Y7LkLxb6l](https://t.co/0Y7LkLxb6l)
> 
> — Cornelius Gouws (@CorneliusIII) [November 1, 2018](https://twitter.com/CorneliusIII/status/1058028660874199041?ref_src=twsrc%5Etfw)

## Security Training

In this day-long training, JP shared how we conduct our security reviews; not just our tools or tricks, but the whole approach. In addition to that knowledge, we tried to impart our school of thought regarding assessments. Far too often, we encounter the belief that audits deliver a list of bugs and, consequently, the ability to say “Our code has been audited!” (and therefore “Our code is safe!”). That’s just part of the picture. Audits should also deliver an assessment of total project risk, guidance on architectural and development lifecycle, and someone to talk to.

We’re running the training again on December 11th in New York. [Reserve yourself a seat](https://www.eventbrite.com/e/smart-contract-security-analysis-tickets-52208151988).

> attending Smart Contract Security workshop by [@japesinator](https://twitter.com/japesinator?ref_src=twsrc%5Etfw) from [@trailofbits](https://twitter.com/trailofbits?ref_src=twsrc%5Etfw) in Prague today, certainly worth the flight from Amsterdam 😎 [#ethereum](https://twitter.com/hashtag/ethereum?src=hash&ref_src=twsrc%5Etfw) [#security](https://twitter.com/hashtag/security?src=hash&ref_src=twsrc%5Etfw) [#smartcontract](https://twitter.com/hashtag/smartcontract?src=hash&ref_src=twsrc%5Etfw) [pic.twitter.com/fdaap2d731](https://t.co/fdaap2d731)
> 
> — rmi7.eth ⛷ (@\_\_rmi\_\_) [November 3, 2018](https://twitter.com/__rmi__/status/1058667396033069057?ref_src=twsrc%5Etfw)

## Devcon Surprise

Instead of going to Devcon, Evan Sultanik stayed home and wrote an Ethereum client fuzzer. [Etheno](https://github.com/trailofbits/etheno) automatically seeks divergences among the world’s Ethereum clients, like the [one that surfaced on Ropsten in October](https://twitter.com/lrettig/status/1051933396065288192). [Etheno automatically identified that same bug in two minutes](https://twitter.com/ESultanik/status/1058358578711552006).

We’re glad that we attended Devcon4, and look forward to participating more in future events.
