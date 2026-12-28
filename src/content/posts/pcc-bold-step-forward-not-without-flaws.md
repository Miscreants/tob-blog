---
title: "PCC: Bold step forward, not without flaws"
description: "Earlier this week, Apple announced Private Cloud Compute (or PCC for short). Without deep context on the state of the art of Artificial Intelligence (AI) and Machine Learning (ML) security, some sensible design choices may seem surprising."
type: post
location: ai/machine-learning
alsoIn: []
authors: ["Adelin Travers"]
date: 2024-06-14
image: ../../assets/og/pcc-bold-step-forward-not-without-flaws.jpg
featured: false
---

Earlier this week, Apple announced [Private Cloud Compute (or PCC for short)](https://security.apple.com/blog/private-cloud-compute/). Without deep context on the state of the art of Artificial Intelligence (AI) and Machine Learning (ML) security, some sensible design choices may seem surprising. Conversely, some of the risks linked to this design are hidden in the fine print. In this blog post, we’ll review Apple’s announcement, both good and bad, focusing on the context of AI/ML security. We recommend Matthew Green’s excellent thread on X for a more general security context on this announcement:

[https://x.com/matthew\_d\_green/status/1800291897245835616](https://x.com/matthew_d_green/status/1800291897245835616)

*Disclaimer: This breakdown is based solely on Apple’s blog post and thus subject to potential misinterpretations of wording. We do not have access to the code yet, but we look forward to Apple’s public PCC Virtual Environment release to examine this further!*

## Review summary

This design is excellent on the conventional non-ML security side. Apple seems to be doing everything possible to make PCC a secure, privacy-oriented solution. However, the amount of review that security researchers can do will depend on what code is released, and Apple is notoriously secretive.

On the AI/ML side, the key challenges identified are on point. These challenges result from Apple’s desire to provide additional processing power for compute-heavy ML workloads today, which incidentally requires moving away from on-device data processing to the cloud. Homomorphic Encryption (HE) is a big hope in the confidential ML field but doesn’t currently scale. Thus, Apple’s choice to process data in its cloud at scale requires decryption. Moreover, the PCC guarantees vary depending on whether Apple will use a PCC environment for model training or inference. Lastly, because Apple is introducing its own custom AI/ML hardware, implementation flaws that lead to information leakage will likely occur in PCC when these flaws have already been patched in leading AI/ML vendor devices.

## Running commentary

We’ll follow the release post’s text in order, section-by-section, as if we were reading and commenting, halting on specific passages.

### Introduction

![Apple PCC blog excerpt: for the most sensitive data, Apple believes end-to-end encryption is our most powerful defense](../../assets/posts/pcc-bold-step-forward-not-without-flaws/35a9a2429ef0593817b567ef901d7358-hu-e516fd3d41f665b5.webp)

When I first read this post, I’ll admit that I misunderstood this passage as Apple starting an announcement that they had achieved end-to-end encryption in Machine Learning. This would have been even bigger news than the actual announcement.

That’s because Apple would need to use Homomorphic Encryption to achieve full end-to-end encryption in an ML context. HE allows computation of a function, typically an ML model, without decrypting the underlying data. HE has been making steady progress and is a future candidate for confidential ML ([see for instance this 2018 paper](https://www.usenix.org/system/files/conference/usenixsecurity18/sec18-juvekar.pdf)). However, this would have been a major announcement and shift in the ML security landscape because HE is still considered too slow to be deployed at the cloud scale and in complex functions like ML. More on this later on.

Note that [Multi-Party Computation (MPC)](https://en.wikipedia.org/wiki/Secure_multi-party_computation)—which allows multiple agents, for instance the server and the edge device, to compute different parts of a function like an ML model and aggregate the result privately—would be a distributed scheme on both the server and edge device which is different from what is presented here.

![Apple PCC blog excerpt: powerful AI hardware in the data center requires unencrypted access to the user’s request and personal data](../../assets/posts/pcc-bold-step-forward-not-without-flaws/c6c22539ffa2eab45ddae92f499b6439-hu-57a4ae1fd18c8a62.webp)

The term “*requires unencrypted access*” is the key to the PCC design challenges. Apple could continue processing data on-device, but this means abiding by mobile hardware limitations. The complex ML workloads Apple wants to offload, like using Large Language Models (LLM), exceed what is practical for battery-powered mobile devices. Apple wants to move the compute to the cloud to provide these extended capabilities, but HE doesn’t currently scale to that level. Thus to provide these new capabilities of service presently, Apple requires access to unencrypted data.

This being said, Apple’s design for PCC is exceptional, and the effort required to develop this solution was extremely high, going beyond most other cloud AI applications to date.

![Apple PCC blog excerpt: cloud AI security and privacy guarantees are difficult to verify and enforce](../../assets/posts/pcc-bold-step-forward-not-without-flaws/fc636d2af37ed28e057f731b4ab4a2eb-hu-79014d0265dc3f0c.webp)

Thus, the security and privacy of ML models in the cloud is an unsolved and active research domain when an auditor only has access to the model.

A good example of these difficulties can be found in [Machine Unlearning](https://arxiv.org/abs/1912.03817)—a privacy scheme that allows removing data from a model—that was [shown to be impossible to formally prove](https://www.usenix.org/system/files/sec22fall_thudi.pdf) by just querying a model. Unlearning must thus be proven at the algorithm implementation level.

When the underlying entirely custom and proprietary technical stack of Apple’s PCC is factored in, external audits become significantly more complex. Matthew Green [notes](https://x.com/matthew_d_green/status/1800297775860764762) that it’s unclear what part of the stack and ML code and binaries Apple will release to audit ML algorithm implementations.

![Apple PCC blog excerpt: it’s difficult to provide runtime transparency for AI in the cloud](../../assets/posts/pcc-bold-step-forward-not-without-flaws/467f6a667fe1d6dcbedfc40d11d45dd9-hu-1747526b07518299.webp)

This is also definitely true. Members of the ML Assurance team at Trail of Bits have been releasing attacks that modify the ML software stack at runtime since 2021. Our attacks have exploited the widely used pickle [VM for traditional RCE backdoors](/ai/machine-learning/never-a-dill-moment-exploiting-machine-learning-pickle-files/) and [malicious custom ML graph operators](https://github.com/alkaet/LobotoMl/tree/main/ONNX_runtime_hacks) on Microsoft’s ONNXRuntime. [Sleepy Pickles](/ai/machine-learning/exploiting-ml-models-with-pickle-file-attacks-part-1/), our most recent attack, uses a runtime attack to dynamically swap an ML model’s weights when the model is loaded.

![Apple PCC blog excerpt: for cloud requests to live up to the security and privacy guarantees users expect from their devices, the traditional cloud service security model isn’t a viable starting point](../../assets/posts/pcc-bold-step-forward-not-without-flaws/de2be058a8ec445a934f041818dd5034-hu-5d54f7b3275d5fb3.webp)

This is also true; the design later introduced by Apple is far better than many other existing designs.

### Designing Private Cloud compute

![Apple PCC blog excerpt: Private Cloud Compute must use personal user data exclusively to fulfill the user’s request, and this data must not be retained](../../assets/posts/pcc-bold-step-forward-not-without-flaws/b2faf3fb6b92efc671b4e47eb7e59dce-hu-15a38a57842b5526.webp)

From an ML perspective, this claim depends on the intended use case for PCC, as it cannot hold true in general. This claim may be true if PCC is only used for model inference. The rest of the PCC post only mentions inference which suggests that PCC is not currently used for training.

However, if PCC is used for training, then data *will be retained*, and stateless computation that leaves no trace is likely impossible. This is because [ML models retain data](https://arxiv.org/abs/1802.08232) encoded in their weights as part of their training. This is why the research field of Machine Unlearning introduced above exists.

The big question that Apple needs to answer is thus whether it will use PCC for training models *in the future*. As others have noted, this is an easy slope to slip into.

![Apple PCC blog excerpt: non-targetability requires that a limited PCC compromise must not allow the attacker to steer requests from specific users to compromised nodes](../../assets/posts/pcc-bold-step-forward-not-without-flaws/04355c38e1c9a691f552ae49af1f0742-hu-33cba9c4852b179f.webp)

Non-targetability is a really interesting design idea that hasn’t been applied to ML before. It also mitigates hardware leakage vulnerabilities, which we will see next.

### Introducing Private Cloud Compute nodes

![Apple PCC blog excerpt: the root of trust for Private Cloud Compute is a custom-built compute node using the same hardware security technologies as iPhone, including Secure Enclave and Secure Boot](../../assets/posts/pcc-bold-step-forward-not-without-flaws/1e444aedbb981a9b0a56c22b3bf95302-hu-81bb0dfde93a6fc7.webp)

As others have noted, using Secure Enclaves and Secure Boot is excellent since it ensures only legitimate code is run. GPUs will likely continue to play a large role in AI acceleration. Apple has been building its own GPUs for some time, with its M series now in the third generation [rather than using Nvidia’s](https://blog.greggant.com/posts/2021/10/13/apple-vs-nvidia-what-happened.html), which are more pervasive in ML.

However, enclaves and attestation will [provide only limited guarantees to end-users](https://x.com/lcamtuf/status/1800362737241047218), as Apple effectively owns the attestation keys. Moreover, enclaves and GPUs have had vulnerabilities and side channels that resulted in exploitable leakage in ML. Apple GPUs have not yet been battle-tested in the AI domain as much as Nvidia’s; thus, these accelerators may have security issues that their Nvidia counterparts do not have. For instance, Apple’s custom hardware was and remains affected by the [LeftoverLocals vulnerability](/ai/machine-learning/leftoverlocals-listening-to-llm-responses-through-leaked-gpu-local-memory/) when Nvidia’s hardware was not. LeftoverLocals is a GPU hardware vulnerability released by Trail of Bits earlier this year. It allows an attacker collocated with a victim on a vulnerable device to listen to the victim’s LLM output. Apple’s M2 processors are still currently impacted at the time of writing.

This being said, the PCC design’s non-targetability property may help mitigate LeftoverLocals for PCC since it prevents an attacker from identifying and achieving collocation to the victim’s device.

![Apple PCC blog excerpt: Apple built a custom set of cloud extensions and used Swift on Server to build a new Machine Learning stack for hosting its cloud-based foundation model](../../assets/posts/pcc-bold-step-forward-not-without-flaws/a3a75f6fe4bc296c36acc84a641091bd-hu-82125938157e79e4.webp)

This is important as Swift is a compiled language. Swift is thus not prone to the dynamic runtime attacks that affect languages like Python which are more pervasive in ML. Note that Swift would likely only be used for CPU code. The GPU code would likely be written in Apple’s [Metal GPU programming framework](https://developer.apple.com/documentation/metalperformanceshaders/). More on dynamic runtime attacks and Metal in the next section.

#### Stateless computation and enforceable guarantees

![Apple PCC blog excerpt: since Private Cloud Compute needs to access data in the user’s request, complete end-to-end encryption is not an option, so the PCC compute node must have technical enforcement for the privacy of user data](../../assets/posts/pcc-bold-step-forward-not-without-flaws/659c240a0489d403a25e12851a660ab7-hu-aee96d533e600092.webp)

Apple’s solution is not end-to-end encrypted but rather an enclave-based solution. Thus, it does not represent an advancement in HE for ML but rather a well-thought-out combination of established technologies. This is, again, impressive, but the data is decrypted on Apple’s server.

![Apple PCC blog excerpt: all code that can run on the node must be part of a trust cache signed by Apple, loaded by the Secure Enclave, and cannot be changed or amended at runtime](../../assets/posts/pcc-bold-step-forward-not-without-flaws/f4ec81475fe97a53d4da44d95eb32e94-hu-1de12ced32edfef9.webp)

As presented in the introduction, using compiled Swift and signed code throughout the stack should prevent attacks on ML software stacks at runtime. Indeed, the ONNXRuntime attack defines a backdoored custom ML primitive operator by loading an adversary-built shared library object, while the Sleepy Pickle attack relies on dynamic features of Python.

Just-in-Time (JIT) compiled code has historically been a steady source of remote code execution vulnerabilities. JIT compilers are notoriously difficult to implement and create new executable code by design, making them a highly desirable attack vector. It may surprise most readers, but JIT is widely used in ML stacks to speed up otherwise slow Python code. JAX, an ML framework that is the basis for Apple’s own [AXLearn ML framework](https://github.com/apple/axlearn), is a particularly [prolific user of JIT](https://jax.readthedocs.io/en/latest/jit-compilation.html). Apple avoids the security issues of JIT by not using it. Apple’s ML stack is instead built in Swift, a memory safe ahead-of-time compiled language that does not need JIT for runtime performance.

![Apple PCC blog excerpt: the inference control and dispatch layers are written in Swift, ensuring memory safety, and use separate address spaces to isolate initial processing of requests](../../assets/posts/pcc-bold-step-forward-not-without-flaws/339bdca4bbd4d29ecc27794b62c747c0-hu-d229f685668b988d.webp)

As we’ve said, the GPU code would likely be written in Metal. Metal does not enforce memory safety. Without memory safety, attacks like LeftoverLocals are possible (with limitations on the attacker, like machine collocation).

#### No privileged runtime access

![Apple PCC blog excerpt: the system doesn’t include a general-purpose logging mechanism; only pre-specified, structured, and audited logs and metrics can leave the node](../../assets/posts/pcc-bold-step-forward-not-without-flaws/71a43132c834a79270e5dd951399ba1b-hu-2354c55c3bf4375c.webp)

This is an interesting approach because it shows Apple is willing to trade off infrastructure monitoring capabilities (and thus potentially reduce PCC’s reliability) for additional security and privacy guarantees. To fully understand the benefits and limits of this solution, ML security researchers would need to know what exact information is captured in the structured logs. A complete analysis thus depends on Apple’s willingness or unwillingness to release the schema and pre-determined fields for these logs.

Interestingly, limiting the type of logs could increase ML model risks by preventing ML teams from collecting adequate information to manage these risks. For instance, the choice of collected logs and metrics may be insufficient for the ML teams to detect distribution drift—when input data no longer matches training data and the model performance decreases. If our understanding is correct, most of the collected metrics will be metrics for SRE purposes, meaning that data drift detection would not be possible. If the collected logs include ML information, accidental data leakage is possible but unlikely.

#### Non-targetability

![Apple PCC blog excerpt: the threat model for Private Cloud Compute includes an attacker with physical access to a compute node and a high level of sophistication](../../assets/posts/pcc-bold-step-forward-not-without-flaws/4781503ecdba528b13b1db9f55b890df-hu-dc0212e00c677ff1.webp)

This is excellent as lower levels of the ML stack, including the physical layer, are sometimes overlooked in ML threat models.

![Apple PCC blog excerpt: target diffusion starts with request metadata, which leaves out any personally identifiable information about the source device or user](../../assets/posts/pcc-bold-step-forward-not-without-flaws/9450a21ebb9f95784023dd73dd1d360a-hu-4e74cc60173f8883.webp)

The term “metadata” is important here. Only the metadata can be filtered away in the manner Apple describes. However, there are virtually no ways of filtering out all PII in the body content sent to the LLM. Any PII in the body content will be processed unencrypted by the LLM. If PCC is used for inference only, this risk is mitigated by structured logging. If PCC is also used for training, which Apple has yet to clarify, we recommend not sharing PII with systems like these when it can be avoided.

![Apple PCC blog excerpt: as the load balancer has no identifying information about the user or device for which it’s choosing nodes, it cannot bias the set for targeted users](../../assets/posts/pcc-bold-step-forward-not-without-flaws/383c58ef15d61c08c0bc59ebbf48a39a-hu-fc87c2351ed9f1c4.webp)

It *might* be possible for an attacker to obtain identifying information in the presence of side channel vulnerabilities, for instance, linked to implementation flaws, that leak some information. However, this is unlikely to happen in practice: the cost placed on the adversary to simultaneously exploit both the load balancer and side channels will be prohibitive for non-nation state threat actors.

![Apple PCC blog excerpt: the selection of PCC nodes by the load balancer is statistically auditable to protect against a highly sophisticated attack combining node compromise and load balancer control](../../assets/posts/pcc-bold-step-forward-not-without-flaws/6a8dc553373e22af295d1c0764bc1474-hu-c6e1e5daca99febe.webp)

An adversary with this level of control should be able to spoof the statistical distribution of nodes unless the auditing and statistical analysis are done at the network level.

#### Verifiable transparency

![Apple PCC blog excerpt: Apple will make software images of every production build of PCC publicly available for security research](../../assets/posts/pcc-bold-step-forward-not-without-flaws/6a84f47829c22bf772368c0bdd17fc3c-hu-79175ce1e16e24e0.webp)

This is nice to see! Of course, we do not know if these will need to be analyzed through extensive reverse engineering, which will be difficult, if not impossible, for Apple’s custom ML hardware. It is still a commendable rare occurrence for projects of this scale.

## PCC: Security wins, ML questions

Apple’s design is excellent from a security standpoint. Improvements on the ML side are always possible. However, it is important to remember that those improvements are tied to some open research questions, like the scalability of homomorphic encryption. Only future vulnerability research will shed light on whether implementation flaws in hardware and software will impact Apple. Lastly, only time will tell if Apple continuously commits to security and privacy by only using PCC for inference rather than training and implementing homomorphic encryption as soon as it is sufficiently scalable.
