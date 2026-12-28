---
title: "PrivacyRaven Has Left the Nest"
description: "If you work on deep learning systems, check out our new tool, PrivacyRaven—it’s a Python library that equips engineers and researchers with a comprehensive testing suite for simulating privacy attacks on deep learning systems."
type: post
location: ai/machine-learning
alsoIn: [secure-engineering/appsec, programs/internships]
authors: ["Suha Sabi Hussain"]
date: 2020-10-08
image: ../../assets/og/privacyraven-has-left-the-nest.jpg
featured: false
---

If you work on deep learning systems, check out our new tool, [PrivacyRaven](https://github.com/trailofbits/PrivacyRaven)—it’s a Python library that equips engineers and researchers with a comprehensive testing suite for simulating privacy attacks on deep learning systems.

![PrivacyRaven logo showing an illustrated raven above the text “Privacy Raven”](../../assets/posts/privacyraven-has-left-the-nest/b34ff562dccb7015df6b6d45a53c141b-hu-369ecaf54f568235.webp)

*PrivacyRaven is a comprehensive testing suite for simulating privacy attacks on deep learning systems*

Because deep learning enables software to perform tasks without explicit programming, it’s become ubiquitous in sensitive use cases such as:

-   Fraud detection,
-   Medical diagnosis,
-   Autonomous vehicles,
-   Facial recognition,
-   … and more.

Unfortunately, deep learning systems are also vulnerable to privacy attacks that compromise the confidentiality of the training data set and the intellectual property of the model. And unlike other forms of software, deep learning systems lack extensive assurance testing and analysis tools such as fuzzing and static analysis.

<iframe src="https://www.youtube-nocookie.com/embed/tKFc0ZsWNX4" title="YouTube video" loading="lazy" allowfullscreen=""></iframe>

## The CATastrophic Consequences of Privacy Attacks

But wait—are such privacy attacks likely? After all, medical applications using deep learning are subject to strict patient privacy regulations.

Unfortunately, yes. Imagine you’re securing a medical diagnosis system for detecting brain bleeds using CAT scan images:

![Diagram showing a brain scan processed by a brain bleed detection model that outputs “Yes” or “No”](../../assets/posts/privacyraven-has-left-the-nest/68633a1c74be964a7a2dc3445e52cd65-hu-9f54794bd2d1e9d4.webp)

Now, suppose the deep learning model in this image predicts whether or not a patient has a brain bleed and responds with a terse “Yes” or “No” answer. This setting provides users with as little access to the model as possible, so you might think there’s not much an adversary could learn. However, even when strongly restricted, an adversary modeled by PrivacyRaven can:

-   Steal the intellectual property of the medical diagnosis system by creating a copycat through a **[model extraction attack](https://arxiv.org/pdf/1806.05476.pdf)**.
-   Re-identify patients within the training data set through a **[membership inference attack](https://arxiv.org/abs/1610.05820)**.
-   Recreate private input data by reconstructing the CAT scan images used to train the deep learning model with a **[model inversion attack](https://blog.openmined.org/extracting-private-data-from-a-neural-network/)**.

Evidently, an adversary can critically compromise the confidentiality of this system, so it has to be defended against privacy attacks to be considered secure. Otherwise, any major vulnerability has the potential to undermine trust and participation in all such systems.

## PrivacyRaven Design Goals

Many other deep learning security techniques are onerous to use, which discourages their adoption. PrivacyRaven is meant for a broad audience, so we designed it to be:

-   **Usable:** Multiple levels of abstraction allow users to either automate much of the internal mechanics or directly control them, depending on their use case and familiarity with the domain.
-   **Flexible:** A modular design makes the attack configurations customizable and interoperable. It also allows new privacy metrics and attacks to be incorporated straightforwardly.
-   **Efficient:** PrivacyRaven reduces the boilerplate, affording quick prototyping and fast experimentation. Each attack can be launched in fewer than 15 lines of code.

As a result, PrivacyRaven is appropriate for a range of users, e.g., a security engineer analyzing bot detection software, an ML researcher pioneering a novel privacy attack, an ML engineer choosing between differential privacy techniques, and a privacy researcher [auditing data provenance in text-generation models](https://arxiv.org/pdf/1811.00513.pdf).

## Threat Model

Optimized for usability, efficiency, and flexibility, PrivacyRaven allows users to simulate privacy attacks. Presently, the attacks provided by PrivacyRaven operate under the most restrictive threat model, i.e., they produce worst-case scenario analyses. (This may change as PrivacyRaven develops.) The modeled adversary only receives labels from an API that queries the deep learning model, so the adversary directly interacts only with the API, not the model:

![Diagram showing an adversary querying an API that connects to a model and its training dataset](../../assets/posts/privacyraven-has-left-the-nest/f4553db1a17e7b7c243a39120dc4119b-hu-9ef129c1a743bd83.webp)

Many other known machine learning attacks exploit the auxiliary information released under weaker threat models. For instance, under the white-box threat model, many systems allow users to access model parameters or loss gradients. Some black-box attacks even assume that the adversary receives full confidence predictions or model explanations.

Despite the possible benefits of these features, if you are deploying a deep learning system, we recommend reducing user access and adhering to PrivacyRaven’s threat model. The extra information provided under the aforementioned weaker threat models substantially increases the effectiveness and accessibility of attacks.

## PrivacyRaven Features

PrivacyRaven provides three types of attacks: model extraction, membership inference, and model inversion. Most of the library is dedicated to wrappers and interfaces for launching these attacks, so users don’t need an extensive background in machine learning or security.

## 1\. Model Extraction

Model extraction attacks directly violate the intellectual property of a system. The primary objective is to *extract a substitute model*, or grant an adversary a copycat version of the target.

These attacks fall into two categories: optimized for high accuracy or optimized for high fidelity. A high-accuracy substitute model attempts to perform the task to the best of its ability. If the target model incorrectly classifies a data point, the substitute model will prioritize the correct classification. In contrast, a high-fidelity substitute model will duplicate the errors of the target model.

High-accuracy attacks are typically financially motivated. Models are often embedded in a [Machine-Learning-as-a-Service](https://www.techopedia.com/definition/32434/machine-learning-as-a-service-mlaas) distribution scheme, where users are billed according to the number of queries they send. With a substitute model, an adversary can avoid paying for the target and profit from their own version.

High-fidelity attacks are used for reconnaissance to learn more about the target. The substitute model extracted using this attack allows the adversary to launch other classes of attacks, including membership inference and model inversion.

Because the existing methods of model extraction often adopt disparate approaches, most security tools and implementations treat each extraction attack distinctly. PrivacyRaven instead partitions model extraction into multiple phases that encompass most attacks found in the literature (notably excluding cryptanalytic extraction):

![Diagram showing the three model extraction phases: Synthesis, Training, and Retraining](../../assets/posts/privacyraven-has-left-the-nest/245a65e1edaab27b9e1ba4c1df7c5b9d-hu-fe83a22775ec7241.webp)

1.  **Synthesis:** First, synthetic data is generated with techniques such as leveraging public data, exploiting population statistics, and [collecting adversarial examples](http://jin.ece.ufl.edu/papers/NDSS2020_CloudLeak.pdf).
2.  **Training:** A preliminary substitute model is trained on the synthetic dataset. Depending on the attack objectives and configuration, this model doesn’t need to have the same architecture as the target model.
3.  **Retraining:** The substitute model is retrained using a subset sampling strategy to optimize the synthetic data quality and the overall attack performance. This phase is optional.

With this modular approach, users can quickly switch between different synthesizers, sampling strategies, and other features without being limited to configurations that have already been tested and presented. For example, a user may combine a synthesizer found in one paper on extraction attacks with a subset sampling strategy found in another one.

## 2\. Membership Inference

Membership inference attacks are, at their core, re-identification attacks that undermine trust in the systems they target. For example, patients have to trust medical diagnosis system developers with their private medical data. But if a patient’s participation, images, and diagnosis are recovered by an adversary, it will diminish the trustworthiness of the whole system.

PrivacyRaven separates membership inference into different phases:

![Diagram showing Extraction and Robustness feeding into a Training phase](../../assets/posts/privacyraven-has-left-the-nest/6cec1bd414e09e308e39c078bf50e7e6-hu-80b5e844e145f1bb.webp)

During a membership inference attack, an attack network is trained to detect whether a data point is included in the training dataset. To train the attack network, a model extraction attack is launched. The outputs are combined with [adversarial robustness](https://openai.com/blog/adversarial-example-research/) calculations to generate the dataset.

Unlike similar tools, PrivacyRaven integrates the model extraction API, which makes it easier to optimize the first phase, improve attack performance, and achieve stronger privacy guarantees. Additionally, PrivacyRaven is one of the first implementations of [label-only membership inference attacks](https://arxiv.org/abs/2007.14321).

## 3\. Model Inversion

Model inversion attacks look for data that the model has already memorized. Launching an inversion attack on the medical diagnosis system, for instance, would yield the CAT scan’s training dataset. In PrivacyRaven, this attack will be implemented by training a neural network to act as the inverse of the target model. Currently, this feature is in incubation and will be integrated into future PrivacyRaven releases.

## Upcoming Flight Plans

We are rapidly adding more methods for model extraction, membership inference, and model inversion. Likewise, we’ll improve and extend the capabilities of PrivacyRaven to address the priorities of the larger deep learning and security communities. Right now, we’re considering:

1.  **An enhanced interface for metrics visualizations:** We intend PrivacyRaven to generate a high-quality output that balances comprehensiveness and clarity, so it lucidly demonstrates the attack’s impact to non-experts while still providing a measure of control for more specialized use cases.
2.  **Automated hyperparameter optimization:** [Hyperparameter](https://deepai.org/machine-learning-glossary-and-terms/hyperparameter) choices are both difficult to reason about and critical to the success of privacy attacks. We plan to incorporate hyperparameter optimization libraries like [Optuna](https://optuna.org/) to help users avoid major pitfalls and reach their objectives faster.
3.  **Verification of differential privacy or machine unlearning:** Multiple mechanisms for auditing the implementations of differential privacy and machine unlearning exist, including [using minimax rates to construct property estimators](https://arxiv.org/abs/1905.10335) or [manipulating data poisoning attacks](https://arxiv.org/abs/2006.07709). Consolidating these techniques would bolster the evaluation of privacy-preserving machine learning techniques.
4.  **Privacy thresholds and metric calculations:** Coupling metrics for privacy grounded in information theory and other fields of mathematics with practical privacy attacks is a nascent endeavor that would greatly benefit the field in its current state.
5.  **More classes of attacks:** We would like to incorporate attacks that specifically target [federated learning](https://blog.openmined.org/what-is-federated-learning/) and [generative models](https://en.wikipedia.org/wiki/Generative_model) as well as [side channel](https://www.usenix.org/system/files/sec19-batina.pdf) and [property inference](https://dl.acm.org/doi/pdf/10.1145/3243734.3243834) attacks.

## PrivacyRaven in Practice

To attack any deep learning model, PrivacyRaven requires only a query function from a classifier, regardless of the original programming framework or current distribution method. Here’s a model extraction attack executed with PrivacyRaven.

![Screenshot of PrivacyRaven code showing a query function for a PyTorch Lightning victim model boxed in blue, the EMNIST dataset download boxed in red, and the model extraction attack configuration boxed in green](../../assets/posts/privacyraven-has-left-the-nest/6c650831874e9b2231d97919072a8001-hu-3286a4c73398a557.webp)

Inside the blue box, a query function is created for a PyTorch Lightning model included with the library (executed after the requisite components are imported). To accelerate prototyping, PrivacyRaven includes a number of victim models. The target model in this example is a fully connected neural network trained on the [MNIST dataset](https://en.wikipedia.org/wiki/MNIST_database). The single line inside of the red box downloads the [EMNIST dataset](https://www.nist.gov/itl/products-and-services/emnist-dataset) to seed the attack. The bulk of the attack is the attack configuration, located in the green box. Here, the [copycat synthesizer](https://github.com/trailofbits/PrivacyRaven/blob/master/src/privacyraven/extraction/synthesis.py) helps train the [ImageNetTransferLearning classifier](https://github.com/trailofbits/PrivacyRaven/tree/master/src/privacyraven/models).

The output of this example is quite detailed, incorporating statistics about the target and substitute models in addition to metrics regarding the synthetic dataset and overall attack performance. For instance, the output may include statements like:

-   The accuracy of the substitute model is 80.00%.
-   Out of 1,000 data points, the target model and substitute model agreed on 900 data points.

This example demonstrates the core attack interface where attack parameters are defined individually. PrivacyRaven alternatively offers a run-all-attacks and a literature-based interface. The former runs a complete test on a single model, and the latter provides specific attack configurations from the literature.

## The Future of Defense

Until now, in the arms race between privacy attacks and defense, engineers and researchers have not had the privacy analysis tools they need to protect deep learning systems. [Differential privacy](https://priml-workshop.github.io/priml2019/papers/PriML2019_paper_47.pdf) and [stateful detection](https://arxiv.org/abs/1805.02628) have emerged as two potential solutions to explore, among others. We hope PrivacyRaven will lead to the discovery and refinement of more effective defenses or mitigations. Check out the [awesome-ml-privacy-attacks GitHub repository](https://github.com/stratosphereips/awesome-ml-privacy-attacks) for a curated collection of research on privacy attacks and defenses.

## Contribute to PrivacyRaven

We’re excited to continue developing PrivacyRaven, and eagerly anticipate more applications. Try it out and [contribute to PrivacyRaven now on GitHub](https://github.com/trailofbits/PrivacyRaven): Incorporate a new synthesis technique, make an attack function more readable, etc.!

On a personal note, building PrivacyRaven was the primary objective of my internship this summer at Trail of Bits. It was a rewarding experience: I learned more about cutting-edge areas of security, developed my software engineering skills, and presented my PrivacyRaven work at Empire Hacking and the [OpenMined Privacy Conference](https://www.youtube.com/watch?v=F46lX5VIoas&t=2h21m50s).

I’m continuing my internship through this winter, and look forward to applying what I’ve already learned to new problems. Feel free to contact me about PrivacyRaven or anything related to trustworthy machine learning at [suha.hussain@trailofbits.com](mailto:suha.hussain@trailofbits.com) or [@suhackerr](https://twitter.com/suhackerr).
