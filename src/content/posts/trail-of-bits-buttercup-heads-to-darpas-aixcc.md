---
title: "Trail of Bits’ Buttercup heads to DARPA’s AIxCC"
description: "With DARPA’s AI Cyber Challenge (AIxCC) semifinal starting today at DEF CON 2024, we want to introduce Buttercup, our AIxCC submission. Buttercup is a Cyber Reasoning System (CRS) that combines conventional cybersecurity techniques like fuzzing and static analysis with AI and machine learning to find and fix software vulnerabilities."
type: post
location: programs/aixcc
alsoIn: [ai/machine-learning, programs/darpa]
authors: ["Dan Guido"]
date: 2024-08-09
image: ../../assets/og/trail-of-bits-buttercup-heads-to-darpas-aixcc.jpg
featured: false
---

With [DARPA’s AI Cyber Challenge (AIxCC)](https://aicyberchallenge.com/) semifinal starting today at DEF CON 2024, we want to introduce Buttercup, our AIxCC submission. Buttercup is a Cyber Reasoning System (CRS) that combines conventional cybersecurity techniques like fuzzing and static analysis with AI and machine learning to find and fix software vulnerabilities. The system is designed to operate within the competition’s [strict time and budget constraints](https://aicyberchallenge.com/semifinals/).

Since DARPA awarded us and six other small businesses $1 million in March to develop a CRS for AIxCC, we’ve been working nonstop on Buttercup, and we finally submitted it in mid-July. We’re excited to participate in the semifinals, where DARPA will test our CRS for its ability to find and fix vulnerabilities more efficiently than humans. Many Trail of Bits engineers who developed Buttercup will be at DEF CON. Please come say hi!

![The Buttercup logo](../../assets/posts/trail-of-bits-buttercup-heads-to-darpas-aixcc/2f61902c6818657ae2416abaa34c0a73-hu-db394a0834b4327c.webp)

*The logo of our CRS, Buttercup*

This post will introduce the team behind Buttercup and explain why we’re competing, the challenges we’ve faced, and what comes next.

## Why we’re competing

At Trail of Bits, one of our core pillars is strengthening the security community by contributing to open-source software, developing tools, and sharing our knowledge. Open-source software is vital, powering much of today’s technology—from the Linux operating system, which runs millions of servers worldwide, to the Apache HTTP Server, which serves a significant portion of the internet. However, the real problem lies in the sheer volume and complexity of open-source code, making it difficult to keep secure.

Dan Guido explained, “There’s just too much code to look through, and it’s too complex to find all the vulnerabilities all over the globe. We’re writing more software every day and we’re becoming more dependent on software, but the number of security engineers has not scaled with the need to perform that work. AI is an opportunity that might help us find and fix security issues that are now pervasive and increasing in number.”

<iframe src="https://player.vimeo.com/video/986446186?h=45c364c938" title="Embedded content" loading="lazy" allowfullscreen=""></iframe>

<p align="center"><a href="https://aicyberchallenge.com/education/"><em>Watch other interviews about the competition</em></a></p>

Our work on Buttercup aims to address these challenges, reinforcing our belief that securing open-source software is essential for a safer world. By developing advanced AI-driven solutions, Trail of Bits is not only competing for innovation but also contributing to a broader mission of securing the systems we all depend on.

## The team behind Buttercup

Our AIxCC team consisted of 19 engineers, each working on a sub-team with a specific goal and task. We were a fully remote team, working almost around the clock due to different time zones, which presented challenges and opportunities. First, let’s introduce our team leads:

![The seven engineering leads who developed Buttercup: Michael Brown, Ian Smith, Riccardo Schirone, Eric Kilmer, Ronald Eytchison, Evan Downing, and Francesco Bertolaccini](../../assets/posts/trail-of-bits-buttercup-heads-to-darpas-aixcc/751c302d09fed7d1d88f1571eb21843c-hu-be221f9b29c1f4c1.webp)

*The core team that developed Buttercup*

The other team members who worked on Buttercup are Alan Cao, Alessandro Gario, Akshay Kumar, Boyan Milanov, Marek Surovic, Brad Swain, William Tan, and Amanda Stickler.

Artem Dinaburg, Andrew Pan, Henrik Brodin, and Evan Sultanik made valuable contributions in the initial phases of Buttercup’s development.

## Introducing Buttercup: Our AIxCC submission

Buttercup, our CRS for AIxCC, represents a significant leap forward in automated vulnerability detection and remediation. Here’s what makes Buttercup unique:

1.  **Hybrid approach:** Buttercup combines conventional cybersecurity techniques like fuzzing and static analysis with cutting-edge AI and machine learning. This fusion allows us to leverage the strengths of both approaches, overcoming limitations inherent in each.
2.  **Adaptive vulnerability discovery:** Our system uses large language models (LLMs) to generate seed inputs for fuzzing, significantly reducing the time needed to discover vulnerabilities. This innovative approach helps us work within the competition’s strict time constraints.
3.  **Intelligent contextualization:** Buttercup doesn’t just find vulnerabilities; it understands them. Our system can identify bug-inducing commits and provide crucial context for effective patching.
4.  **AI-driven patching:** We’ve implemented a multiple interactive LLM agent approach for patch generation. These agents collaborate to analyze, debug, and iteratively improve patches based on validation feedback.
5.  **Scalability and resilience:** Drawing from our experience with Cyberdyne in the [Cyber Grand Challenge](https://aicyberchallenge.com/), we’ve designed Buttercup with a distributed architecture that ensures both scalability and resilience to failures.
6.  **Language versatility:** While initially focused on C and Java for the competition, Buttercup’s architecture is designed to be extensible to other programming languages in future iterations.

By combining these capabilities, Buttercup aims to automate the entire vulnerability lifecycle—from discovery to patching—without human intervention. This approach not only meets the competition’s requirements but also pushes the boundaries of what’s possible in automated cybersecurity.

## Adapting to competition constraints

The competition hasn’t been without its challenges. Buttercup’s development took three months and involved building and integrating components and frequent progress check-ins. Along the way, the team continually adapted to evolving requirements and new competition rules from DARPA, which often forced us to redo parts of Buttercup.

The AIxCC posed unique challenges, including a strict four-hour time limit and a $100 limit on LLM queries for each challenge, pushing us to innovate and adapt in ways we hadn’t initially anticipated:

1.  **Optimized seed generation:** We’ve refined our use of LLMs to generate high-quality seed inputs for fuzzing, aiming to discover vulnerabilities more quickly.
2.  **Streamlined workflow:** Our entire pipeline, from vulnerability discovery to patch generation, has been optimized to work within tight time constraints.
3.  **Prioritization strategies:** We’ve implemented intelligent prioritization mechanisms to focus on the most promising leads within the limited timeframe.
4.  **Efficient resource allocation:** Buttercup dynamically allocates computational resources to maximize productivity within the four-hour window.
5.  **Strategic use of LLMs:** The $100 limit on LLM queries per challenge required careful budgeting of our AI resources and emphasized the need for efficient, targeted use of LLMs throughout the process.

Beyond the time limit and resource constraints, we faced several other challenges:

-   **AI unpredictability:** AI’s unpredictability demands precise prompts for useful outputs. It generates probabilistic, not definitive, results. Our system uses feedback from fundamental testing tools and methods like fuzzing to evaluate ambiguous or probabilistic outputs. This lets the team determine if a vulnerability is a false or true positive.
-   **Parallel development:** Building and integrating components simultaneously required exceptional teamwork and adaptability. Our global team worked almost around the clock, leveraging different time zones to make continuous progress.
-   **Evolving requirements:** We continually adapted to new information and rule clarifications from DARPA, sometimes having to reevaluate and adjust our approach.

While we believe looser constraints would allow for discovering deeper, more complex vulnerabilities, we’ve embraced this challenge as an opportunity to push the boundaries of what’s possible in rapid, automated vulnerability discovery and remediation.

## What comes next

On July 15, we finalized and submitted Buttercup for the AIxCC semifinal competition. This submission showcases our work on vulnerability discovery, patching, and orchestration. Our short-term goal is to place in the top seven out of forty-two teams in the semifinals at DEF CON and continue developing Buttercup for the final competition in 2025.

Looking ahead, our long-term goals are to advance the use of AI and ML algorithms in detecting and patching vulnerabilities and transition this technology to government and industry partners. We are committed to releasing Buttercup in line with the competition requirements, continuing our philosophy of contributing to the broader cybersecurity community.

As we embark on this exciting phase of the AIxCC, we invite you to be part of our journey:

1.  **Stay informed:** [Sign up for our newsletter](http://eepurl.com/gPs_Rb) and follow our accounts on [X](https://x.com/trailofbits), [LinkedIn](https://www.linkedin.com/company/trail-of-bits/), and [Mastodon](https://mastodon.social/redirect/accounts/109309031206746512) for updates on our progress in the competition and insights into our work with AI. Our [AI/ML team](https://www.trailofbits.com/services/software-assurance/ai-ml/) has recently shared our work helping secure ML systems by reporting vulnerabilities in [Ask Astro](/ai/machine-learning/auditing-the-ask-astro-llm-qa-app/) and [Sleepy Pickle](/ai/machine-learning/exploiting-ml-models-with-pickle-file-attacks-part-1/) for ML model exploitation.
2.  **Explore our open-source work:** While Buttercup won’t be open-sourced until next year, you can check out our other projects on [GitHub](https://github.com/trailofbits). Our commitment to open-source continues to drive innovation in the cybersecurity community.
3.  **Connect with us at DEF CON:** If you’re attending DEF CON, come say hello to our team at the [AIxCC village](https://defcon.org/html/defcon-32/dc-32-villages.html#aixcc)! We’d love to discuss our approach and explore potential collaborations.
4.  **Partner with us:** We’re here to help companies apply LLMs to cybersecurity challenges. Our experience with Buttercup has given us unique insights into leveraging AI for security—let’s discuss how we can enhance your team.

The AIxCC semifinals mark just the beginning of this journey. By participating in this groundbreaking competition, we’re not just building a tool—we’re shaping the future of cybersecurity. Join us in pushing the boundaries of what’s possible in automated vulnerability discovery and remediation.

*As the semifinals are ongoing, **[follow us on social media](https://x.com/trailofbits/status/1821904882779222174)** to stay up-to-date on our [**overall progress**](https://dashboard.aicyberchallenge.com/collectivesolvehealth) and [**team achievements**](https://dashboard.aicyberchallenge.com/achievements).*
