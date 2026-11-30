---
title: "Formal Analysis of the CBC Casper Consensus Algorithm with TLA+"
description: "As a summer intern at Trail of Bits, I used the PlusCal and TLA+ formal specification languages to explore Ethereum’s CBC Casper consensus protocol and its Byzantine fault tolerance."
type: post
location: blockchain
alsoIn: [programs/internships]
authors: ["Anne Ouyang"]
date: 2019-10-25
featured: false
---

As a summer intern at Trail of Bits, I used the PlusCal and TLA+ formal specification languages to explore Ethereum’s CBC Casper consensus protocol and its Byzantine fault tolerance. This work was motivated by the Medium.com article [Peer Review: CBC Casper](https://medium.com/@muneeb/peer-review-cbc-casper-30840a98c89a) by Muneeb Ali, Jude Nelson, and Aaron Blankstein, which indicated that CBC Casper’s liveness properties impose stricter Byzantine fault thresholds than those suggested by the safety proof. To explore this, [I specified the Casper the Friendly Binary consensus protocol in TLA+](https://github.com/crytic/whipstaff).

As expected, it was impossible to determine finality without a Byzantine fault threshold of less than one-third of the total weight of all validators, which is consistent with Lamport et al.’s original paper on the [Byzantine Generals Problem](https://people.eecs.berkeley.edu/~luca/cs174/byzantine.pdf). However, as long as that condition was satisfied, CBC Casper appeared to function as intended.

## First, a Little Background

The CBC Casper (Correct By Construction) protocol is a PoS consensus protocol designed to one day be used for Ethereum. However, the current state of CBC Casper hasn’t undergone much formal analysis, and its under-specification poses a challenge to the introduction of Ethereum 2.0.

In a distributed network, individual nodes, called validators, use the Minimal CBC Casper family of consensus protocols to make consistent decisions. The protocol’s five parameters are the names and weights of validators, fault tolerant threshold, consensus values, and estimator. Validators make individual decisions based on their current state, which is defined in terms of the messages received, which have three components:

-   **Sender:** the name of a validator sending the message
-   **Estimate:** a subset of values in the consensus values set
-   **Justification:** a set of messages (state) received to arrive at the estimate

As a result, the sending and receiving of messages can be defined as state transitions.

*Equivocation* occurs when a validator sends a pair of messages that do not have each other in their justifications. The *future states* are all reachable states, where the equivocation fault is less than the fault tolerant threshold. Finality is defined by *safety oracles*, which detect when a certain property holds for all future states.

## TLA+ and PlusCal

TLA+ is a formal specification language describing behaviors with states and state transitions. The specifications and state machine models can be checked with the [TLC model checker](https://lamport.azurewebsites.net/tla/tools.html). TLC performs a breadth-first search over the defined state transitions and checks for the properties that need to be satisfied.

### The Byzantine Generals Problem

For context, *[The Byzantine Generals Problem](https://people.eecs.berkeley.edu/~luca/cs174/byzantine.pdf)* is an analogy for decision-making in distributed systems in the presence of malicious individuals. The problem states that a commanding general must send an order to n-1 lieutenant generals such that **1)** all of them obey the same order and **2)** if the commanding general is loyal, then every loyal lieutenant obeys the order. A solution to the problem must ensure that all the loyal generals agree on the same plan, and a small number of traitors cannot lead the generals to a bad plan.

### Now Let’s Dive into the Process

To start, I specified the definitions in the TLA+ language and defined the states and state transitions in terms of sets and set operations. Figure 1 shows a snippet of the specification.

![Figure 1: Snippet of specification in TLA+](../../assets/posts/formal-analysis-of-the-cbc-casper-consensus-algorithm-with-tla/cfb0a635be5e31598551522dd5ecff52-hu-8a20feb9097c2c9.webp)

*Figure 1: Snippet of specification in TLA+*

I specified the message relay in PlusCal, which is more pseudocode-like and can be [automatically transpiled to TLA+](https://lamport.azurewebsites.net/tla/toolbox.html).

![Figure 2: The CBC Casper message relay specified in PlusCal.](../../assets/posts/formal-analysis-of-the-cbc-casper-consensus-algorithm-with-tla/3157cc3f1b69e9a766132356758497aa-hu-25a9ea02f78cfa1f.webp)

*Figure 2: The CBC Casper message relay specified in PlusCal.*

The assumption is that all the messages are sent and received successfully without time delay. The specification does not include message authentication, because it is assumed that the validators can verify the authenticity and source of messages. In this implementation, equivocating validators behave such that they take different subsets of all received messages, use these subsets to obtain the estimates, and send different messages to different validators.

The TLC model checker checks that eventually a clique will be found where all the non-Byzantine nodes can mutually see each other agreeing with a certain estimate in messages, and cannot see each other disagreeing. When this condition is met, finality is achieved, and the model checker should terminate without giving errors, as shown in Figure 3.

![Figure 3: TLC model checking results.](../../assets/posts/formal-analysis-of-the-cbc-casper-consensus-algorithm-with-tla/ea3763c963ea524181acc6ba79876e91-hu-e5b34c7eaadd5de1.webp)

*Figure 3: TLC model checking results.*

When finality cannot be reached, the model checker will detect that a temporal property has been violated, as shown in Figure 4.

![Figure 4: TLC errors.](../../assets/posts/formal-analysis-of-the-cbc-casper-consensus-algorithm-with-tla/8a06e36aaa737f5e2c48f8b99c7d33b2-hu-747f962d64461409.webp)

*Figure 4: TLC errors.*

The temporal property checks for the existence of a clique of validators with a total weight greater than:

![Formula for the minimum total weight of a clique of validators](../../assets/posts/formal-analysis-of-the-cbc-casper-consensus-algorithm-with-tla/bf0090f67ba0c247848e7249351baa75-hu-b23410ddcf03e493.webp)

All the validators in the clique satisfy the following:

-   **None of the validators are Byzantine-faulty.** They do not send equivocating messages.
-   **All the validators can mutually see each other agreeing.** Each validator has exactly one latest message, and they have the same estimate.
-   **None of the validators can mutually see each other disagreeing.** A validator has a latest message in the other’s justification, but has a new latest message that doesn’t have the same estimate as the latest message of the other validator.

In practice, the failure to achieve finality would mean the blockchain stops producing new blocks, since there is no guarantee that a transaction (i.e. an estimate) will not be reversed in the future.

## Conclusion

We find that when the fault-tolerant threshold is set to greater than one-third of the total weight of all the validators, e-cliques cannot be formed. This means finality can be reached when the fault-tolerant threshold is less than one-third of the total weight. This is consistent with “The Byzantine Generals Problem,” which states that the problem “is solvable if and only if more than two-thirds of the generals are loyal.” Intuitively, for the protocol using the clique oracle, a higher fault-tolerant threshold would cause there to be too few validators to form a clique.

While the CBC Casper specification provides a proof of safety, it does not address liveness properties. For example, the CBC Casper blockchain protocol may encounter the problem in which no more blocks can be finalized. Further work is needed in specifying liveness, because finality is a liveness problem and is necessary for a switch to a PoS method. I found no liveness faults, but only tested binary consensus with a very small number of validators. Liveness faults may exist in more sophisticated instantiations of CBC Casper.

## Some Thoughts on Formal Verification and TLA+

Developing an abstract mathematical model and systematically exploring the possible states is an interesting and important way to check the correctness of algorithms. However, I encountered the following challenges:

-   **Few examples of implementation details of the TLA+ language and good practices for formal verification.** Therefore, writing specifications can involve a lot of trial and error.
-   **Unhelpful error messages generated by the TLC model checker when something fails to compile.** The error messages are vague and do not pinpoint a specific location where the error occurs. In addition, the TLA+ toolbox is a Java application, so the error messages are often Java exceptions. Figuring out what’s wrong with the TLA+ specification, given the Java exceptions, is difficult.
-   **Limited documentation of formal verification methods.** Googling a question specific to TLA+ yields very few results. As of \[date\], there were only 39 questions on Stack Overflow with “TLA+” as a tag.

## Thanks

Working at Trail of Bits as an intern this summer was an amazing experience for me. I learned a lot about distributed systems and formal verification and greatly enjoyed the topics. I am glad to have experienced working in security research, and I am motivated to explore more when I go to college.
