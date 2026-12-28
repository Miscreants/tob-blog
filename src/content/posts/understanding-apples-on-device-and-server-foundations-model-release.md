---
title: "Understanding Apple’s On-Device and Server Foundation Models release"
description: "Earlier this week, at Apple’s WWDC, we finally witnessed Apple’s AI strategy. The videos and live demos were accompanied by two long-form releases: Apple’s Private Cloud Compute and Apple’s On-Device and Server Foundation Models. This blog post is about the latter."
type: post
location: ai/machine-learning
alsoIn: []
authors: ["Artem Dinaburg"]
date: 2024-06-14
image: ../../assets/og/understanding-apples-on-device-and-server-foundations-model-release.jpg
featured: false
---

Earlier this week, at Apple’s WWDC, we finally witnessed Apple’s AI strategy. The videos and live demos were accompanied by two long-form releases: [Apple’s Private Cloud Compute](https://security.apple.com/blog/private-cloud-compute/) and [Apple’s On-Device and Server Foundation Models](https://machinelearning.apple.com/research/introducing-apple-foundation-models). This blog post is about the latter.

So, what is Apple releasing, and how does it compare to the current open-source ecosystem? We integrate the video and long-form releases and parse through the marketing speak to bring you the nuggets of information within.

## The sound of silence

**No NVIDIA/CUDA Tax.** What’s unsaid is as important as what is, and those words are CUDA and NVIDIA. Apple goes out of its way to specify that it is not dependent on NVIDIA hardware or CUDA APIs for anything. The training uses [Apple’s AXLearn](https://github.com/apple/axlearn) (which runs on TPUs and Apple Silicon), Server model inference runs on Apple Silicon (!), and the on-device APIs are CoreML and Metal.

Why? [Apple hates NVIDIA with the heat of a thousand suns.](https://blog.greggant.com/posts/2021/10/13/apple-vs-nvidia-what-happened.html) Tim Cook would rather sit in a data center and do matrix multiplication with an abacus than spend millions on NVIDIA hardware. Aside from personal enmity, it is a good business idea. Apple has its own ML stack from the hardware on up and is not hobbled by [GPU supply shortages](https://www.perplexity.ai/page/The-GPU-Shortage-7BswhHKvT_idmwUL0P845Q). Apple also gets to dogfood its hardware and software for ML tasks, ensuring that it’s something ML developers want.

What’s the downside? Apple’s hardware and software ML engineers must learn new frameworks and may accidentally repeat prior mistakes. For example, Apple devices were originally vulnerable to [LeftoverLocals](/ai/machine-learning/leftoverlocals-listening-to-llm-responses-through-leaked-gpu-local-memory/), but NVIDIA devices were not. If anyone from Apple is reading this, [we’d love to audit AXLearn, MLX, and anything else you have cooking](https://www.trailofbits.com/contact/)! Our interests are in the intersection of ML, program analysis, and application security, and your frameworks pique our interest.

## The models

**There are (at least) five models being released.** Let’s count them:

1.  The ~3B parameter on-device model used for language tasks like summarization and Writing Tools.
2.  The large Server model is used for language tasks too complex to do on-device.
3.  The small on-device code model built into XCode used for Swift code completion.
4.  The large Server code model (“Swift Assist”) that is used for complex code generation and understanding tasks.
5.  The diffusion model powering [Genmoji](https://developer.apple.com/videos/play/wwdc2024/10220/) and Image Playground.

There *may* be more; these aren’t explicitly stated but plausible: [a re-ranking model](https://machinelearning.apple.com/research/context-tuning-retrieval) for working with Semantic Search and a model for instruction following that will use [app intents](https://developer.apple.com/videos/play/wwdc2024/10134/) (although this could just be the normal on-device model).

**The ~3B parameter on-device model.** Apple devices are getting an approximately 3B parameter on-device language model trained on web crawl and synthetic data and specially tuned for instruction following. The model is similar in size to [Microsoft’s Phi-3-mini](https://export.arxiv.org/abs/2404.14219) (3.8B parameters) and [Google’s Gemini Nano-2](https://storage.googleapis.com/deepmind-media/gemini/gemini_1_report.pdf) (3.25B parameters). The on-device model will be continually updated and pushed to devices as Apple trains it with new data.

What model is it? A reasonable guess is a derivative of [Apple’s OpenELM](https://huggingface.co/apple/OpenELM-3B-Instruct). The parameter count fits (3B), the training data is similar, and there is extensive discussion of [LoRA and DoRA support in the paper](https://arxiv.org/pdf/2404.14619), which only makes sense if you’re planning a system like Apple has deployed. It is almost certainly not directly OpenELM since the vocabulary sizes do not match and OpenELM has not undergone safety tuning.

![Apple Intelligence architecture diagram showing on-device and server models, orchestration, semantic index, and Private Cloud Compute](../../assets/posts/understanding-apples-on-device-and-server-foundations-model-release/c9af02286f6588420b28687408e86ae3-hu-14176873c8a0582b.webp)

*Apple’s on-device and server model architectures.*

**A large (we’re guessing 130B-180B) Mixture-of-Experts Server model.** For tasks that can’t be completed on a device, there is a large model running on Apple Silicon Servers in their Private Compute Cloud. This model is similar in size and capability to GPT-3.5 and is likely implemented as a Mixture-of-Experts. Why are we so confident about the size and MoE architecture? The open-source comparison models in cited benchmarks (DBRX, Mixtral) are MoE and approximately of that size; it’s too much for a mere coincidence.

![Bar chart comparing Apple Server model win/tie/loss percentages against DBRX-Instruct, GPT-3.5-Turbo, Mixtral-8x22B, and GPT-4-Turbo](../../assets/posts/understanding-apples-on-device-and-server-foundations-model-release/cb23ede1e09d06dc536ab510ee67a6a5-hu-1a3184c65aa5eb31.webp)

*Apple’s Server model compared to open source alternatives and the GPT series from OpenAI.*

**The on-device code model** is cited in the platform state of the union; several examples of Github Copilot-like behavior integrated into XCode are shown. There are no specifics about the model, but a reasonable guess would be a 2B-7B code model fine-tuned for a specific task: fill-in-middle for Swift. The model is trained on Swift code and Apple SDKs (likely both code and documentation). From the demo video, the integration into XCode looks well done; XCode gathers local symbols and proper context for the model to better predict the correct text.

![XCode editor showing Swift code completion suggesting a function signature for sorting videos by release date](../../assets/posts/understanding-apples-on-device-and-server-foundations-model-release/44ed3e4c400613a28b284542f4c08f55-hu-a074f2b80eeaad21.webp)

*Apple’s on-device code model doing FIM completions for Swift code via XCode.*

**The server code model** is branded as [“Swift Assist”](https://www.apple.com/newsroom/2024/06/apple-empowers-developers-and-fuels-innovation-with-new-tools-and-resources/) and also appears in the platform state of the union. It looks to be Apple’s answer to [GitHub Copilot Chat](https://docs.github.com/en/copilot/github-copilot-chat). Not much detail is given regarding the model, but looking at its demo output, we guess it’s a 70B+ parameter model specifically trained on Swift Code, SDKs, and documentation. It is probably fine-tuned for instruction following and code generation tasks using human-created and synthetically generated data. Again, there is tight integration with XCode regarding providing relevant context to the model; the video mentions automatically identifying and using image and audio assets present in the project.

![XCode editor showing Swift Assist generating a struct and sample data for a list of classic Macintosh computers from a natural-language description](../../assets/posts/understanding-apples-on-device-and-server-foundations-model-release/897ff6fced0a47cd23d1440acb809c34-hu-4b92acf31143b242.webp)

*Swift Assist completing a description to code generation task, integrated into XCode.*

**The Image Diffusion Model.** This model is discussed in the Platforms State of the Union and implicitly shown via Genmoji and Image Playground features. Apple has considerable published work on image models, more so than language models (compare the amount of each model type on [Apple’s HF page](https://huggingface.co/apple)). Judging by their architecture slide, there is a base model with a selection of adapters to provide fine-grained control over the exact image style desired.

![Image Playground interface on iPad showing a generated astronaut-style Genmoji with style suggestions like Space, Scientist, and Sci-Fi](../../assets/posts/understanding-apples-on-device-and-server-foundations-model-release/2e9e5df423c88dd4066829c1bb325cd4-hu-14f8e4b5ae3d59fe.webp)

*Image Playground showing the image diffusion model and styling via adapters.*

## Adapters: LoRAs (and DoRAs) galore

The on-device models will come with a set of [LoRAs](https://arxiv.org/abs/2106.09685) and/or [DoRAs](https://arxiv.org/abs/2402.09353) (Adapters, in Apple parlance) that specialize the on-device model to be very good at specific tasks. What’s an adapter? It’s effectively a diff against the original model weights that makes the model good at a specific task (and conversely, worse at general tasks). Since adapters do not have to modify every weight to be effective, they can be small (10s of megabytes) compared to a full model (multiple gigabytes). Adapters can also be dynamically added or removed from a base model, and multiple adapters can stack onto each other (e.g., imagine stacking Mail Replies + Friendly Tone).

For Apple, shipping a base model and adapters makes perfect sense: the extra cost of shipping adapters is low, and due to complete control of the OS and APIs, Apple has an **extremely good idea** of the actual task you want to accomplish at any given time. Apple promises continued updates of adapters as new training data is available and we imagine new adapters can fill specific action niches as needed.

Some technical details: Apple says their adapters modify multiple layers (likely equivalent to [setting target\_modules=”all-linear” in HF’s transformers](https://huggingface.co/docs/peft/main/en/developer_guides/lora#qlora-style-training)). Adapter rank determines how strong an effect it has against the base model; conversely, higher-rank adapters take up more space since they modify more weights. At rank=16 (which from a vibes/feel standpoint is a reasonable compromise between effect and adapter size), the adapters take up 10s of megabytes each (as compared to gigabytes for a 3B base model) and are kept in some kind of warm cache to optimize for responsiveness.

Suppose you’d like to learn more about adapters (the fundamental technology, not Apple’s specific implementation) right now. In that case, you can try via [Apple-native MLX examples](https://github.com/ml-explore/mlx-examples/blob/main/llms/mlx_lm/LORA.md) or [HF’s transformers and PEFT packages](https://www.philschmid.de/fine-tune-llms-in-2024-with-trl).

![Diagram of a set of adapters labeled Summarization, Proofreading, Mail replies, Tone adjustment, Refining, Query handling, Friendly, and Urgency, each branching from a base neural network](../../assets/posts/understanding-apples-on-device-and-server-foundations-model-release/e9d83668c75e51a1919ca058d731ba24-hu-5bab526062367e7d.webp)

*A selection of Apple’s language model adapters.*

## A vector database?

Apple doesn’t explicitly state this, but there’s a strong implication that Siri’s semantic search feature is a vector database; there’s [an explicit comparison](https://developer.apple.com/videos/play/wwdc2024/10131/) that shows Siri now searches based on meaning instead of keywords. Apple allows application data to be indexed, and the index is multimodal (images, text, video). A local application can provide signals (such as last accessed time) to the ranking model used to sort search results.

![Side-by-side comparison of keyword search results for “Windsurfing Carmel” versus semantic search results including related terms like “Sailboarding lessons”](../../assets/posts/understanding-apples-on-device-and-server-foundations-model-release/37b664d7fe240e2d8549cd8c38a5f2d7-hu-9f39d1603ff78b77.webp)

*Siri now searches by semantic meaning, which may imply there is a vector database underneath.*

## Delving into technical details

### Training and data

Let’s talk about some of the training techniques described. They are all ways to parallelize training very large language models. In essence, these techniques are different means to split & replicate the model to train it using an enormous amount of compute and data. Below is a quick explanation of the techniques used, all of which seem standard for training such large models:

-   [Data Parallelism:](https://pytorch.org/tutorials/beginner/ddp_series_theory.html) Each GPU has a copy of the full model but is assigned a chunk of the training data. The gradients from all GPUs are aggregated and used to update weights, which are synchronized across models.
-   [Tensor Parallelism:](https://pytorch.org/tutorials/intermediate/TP_tutorial.html) Specific parts of the model are split across multiple GPUs. PyTorch docs say you will need this once you have a big model or GPU communication overhead becomes an issue.
-   Sequence Parallelism was the hardest topic to find; I had to dig to [page 6 of this paper](https://arxiv.org/pdf/2205.05198). Parts of the transformer can be split to process multiple data items at once.
-   [FSDP](https://pytorch.org/blog/introducing-pytorch-fully-sharded-data-parallel-api/) shards your model across multiple GPUs or even CPUs. Sharding reduces peak GPU memory usage since the whole model does not have to be kept in memory, at the expense of communication overhead to synchronize state. FDSP is [supported by PyTorch](https://pytorch.org/blog/introducing-pytorch-fully-sharded-data-parallel-api/) and is regularly used for finetuning large models.

Surprise! Apple has also crawled the web for training with [AppleBot](https://support.apple.com/en-us/119829). A raw crawl naturally contains a lot of garbage, sensitive data, and PII, which must be filtered before training. Ensuring data quality is hard work! HuggingFace has [a great blog post](https://huggingface.co/spaces/HuggingFaceFW/blogpost-fineweb-v1) about what was needed to improve the quality of their web crawl, FineWeb. Apple had to do something similar to filter out their crawl garbage.

Apple also has licensed training data. Who the data partners are is not mentioned. Paying for high-quality data seems to be the new normal, with large tech companies striking deals with big content providers (e.g., [StackOverflow](https://www.wired.com/story/google-deal-stackoverflow-ai-giants-pay-for-data/), [Reddit](https://openai.com/index/openai-and-reddit-partnership/), [NewsCorp](https://newscorp.com/2024/05/22/news-corp-and-openai-sign-landmark-multi-year-global-partnership/)).

Apple also uses synthetic data generation, which is also fairly standard practice. However, it begs the question: *How does Apple generate the synthetic data?* Perhaps the partnership with OpenAI lets them legally launder GPT-4 output. While synthetic data can do wonders, it is not without its downside—[there are forgetfulness issues with training on a large synthetic data corpus](https://arxiv.org/abs/2305.17493).

### Optimization

This section describes how Apple optimizes its device and server models to be smaller and enable faster inference on devices with limited resources. Many of these optimizations are well known and already present in other software, but it’s great to see this level of detail about what optimizations are applied in production LLMs.

Let’s start with the basics. Apple’s models use [GQA](https://paperswithcode.com/method/grouped-query-attention) (another match with OpenELM). They share vocabulary embedding tables, which implies that some embedding layers are shared between the input and the output to save memory. The on-device model has a 49K token vocabulary (a key difference from OpenELM). The hosted model has a 100K token vocabulary, with special tokens for language and “technical tokens.” The model vocabulary means how many letters and short sequences of words (or tokens) the model recognizes as unique. Some tokens are also used for signaling special states to the model, for instance, the end of the prompt, a request to fill in the middle, a new file being processed, etc. A large vocabulary makes it easier for the model to understand certain concepts and specific tasks. As a comparison, Phi-3 has a vocabulary size of 32K, Llama3 has a vocabulary of 128K tokens, and Qwen2 has a vocabulary of 152K tokens. The downside of a large vocabulary is that it results in more training and inference time overhead.

#### Quantization & palettization

The models are compressed via palettization and quantization to 3.5 bits-per-weight (BPW) but “achieve the same accuracy as uncompressed models.” What does “achieve the same accuracy” mean? Likely, it refers to an acceptable quantization loss. [Below is a graph from a PR to llama.cpp with state-of-the-art quantization losses for different techniques as of February 2024.](https://github.com/ggerganov/llama.cpp/discussions/5063#discussioncomment-8383732) We are not told what Apple’s acceptable loss is, but it’s doubtful a 3.5 BPW compression will have zero loss versus a 16-bit float base model. Using “same accuracy” seems misleading, but I’d love to be proven wrong. Compression also [affects metrics beyond accuracy](https://arxiv.org/pdf/2012.01604), so the model’s ability may be degraded in ways not easily captured by benchmarks.

![Line graph of quantization error percentage versus bits per weight for several quantization techniques including k- and i-quants, AQLM, QuIP#, SpQR, GPTQ, and unpublished i-quants](../../assets/posts/understanding-apples-on-device-and-server-foundations-model-release/116c4de98b10cbcbcdde23b672ea09f3-hu-7c0f957f3d31daac.webp)

*Quantization error compared with bits per weight, from a PR to llama.cpp. The loss at 3.5 BPW is noticeably not zero.*

What is Low Bit Palettization? It’s one of Apple’s compression strategies, described in their [CoreML documentation](https://apple.github.io/coremltools/docs-guides/source/opt-palettization-overview.html). The easiest way to understand it is to use its namesake, image color paletts. An uncompressed image stores the color values of each pixel. A simple optimization is to select some number of colors (say, 16) that are most common to the image. The image can then be encoded as indexes into the color palette and 16 full-color values. Imagine the same technique applied to model weights instead of pixels, and you get palettization. How good is it? Apple publishes some results for the effectiveness of [2-bit and 4-bit palettization](https://apple.github.io/coremltools/docs-guides/source/opt-palettization-perf.html#results). The two-bit paletization looks to provide ~6-7x compression from float16, and 4-bit compression measures out at ~3-4x, with only a slight latency penalty. We can ballpark and assume the 3.5 BPW will compress ~5-6x from the original 16-bit-per-weight model.

![Diagram illustrating palettization: float16 weights are clustered into 2^N clusters and centroids, then stored as N-bit weights with a lookup table](../../assets/posts/understanding-apples-on-device-and-server-foundations-model-release/c0a48c512df039ca95717b6fcf9e3e65-hu-2bae94308dac5cdd.webp)

*Palettization graphic from Apple’s CoreML documentation. Note the similarity to images and color paletts.*

Paletization only applies to model weights; when performing inference, a source of substantial memory usage is runtime state. Activations are the outputs of neurons after applying some kind of transformation function, storing these in deep models can take up a considerable amount of memory, and quantizing them is a way to fit a bigger model for inference. What is quantization? It’s a way to map intervals of a large range (like 16 bits) into a smaller range (like 4 or 8 bits). There is a great graphical demonstration in [this WWDC 2024 video](https://developer.apple.com/videos/play/wwdc2024/10218/?time=448).

![WWDC 2024 slide illustrating quantizing a language model’s float16 weights down to int8 or int4](../../assets/posts/understanding-apples-on-device-and-server-foundations-model-release/e11f007067d3b5c463acfe4234eaa1c5-hu-b6ca64c9e8e8ca84.webp)

Quantization is also applied to embedding layers. Embeddings map inputs (such as words or images) into a vector that the ML model can utilize. The amount/size of embeddings depends on the vocabulary size, which we saw was 49K tokens for on-device models. Again, quantizing this lets us fit a bigger model into less memory at the cost of accuracy.

How does Apple do quantization? The CoreML docs reveal the algorithms are [GPTQ and QAT](https://apple.github.io/coremltools/docs-guides/source/opt-quantization-algos.html).

### Faster inference

The first optimization is caching previously computed values via the KV Cache. LLMs are next-token predictors; they always generate one token at a time. Repeated recomputation of all prior tokens through the model naturally involves much duplicate effort, which can be saved by caching previous results! That’s what the KV cache does. As a reminder, cache management is one of the [two hard problems of computer science](https://www.martinfowler.com/bliki/TwoHardThings.html). KV caching is a standard technique implemented in HF’s transformers package, llama.cpp, and likely all other open-source inference solutions.

Apple promises a time-to-first-token of 0.6ms per prompt token and an inference speed of 30 tokens per second (before other optimizations like token speculation) on an iPhone 15. How does this compare to current open-source models? Let’s run some quick benchmarks!

On an M3 Max Macbook Pro, [phi3-mini-4k](https://huggingface.co/microsoft/Phi-3-mini-4k-instruct-gguf/blob/main/Phi-3-mini-4k-instruct-q4.gguf) quantized as Q4\_K (about 4.5 BPW) has a time-to-first-token of about 1ms/prompt token and generates about 75 tokens/second (see below).

![Terminal output of llama-bench benchmarking phi3-mini-4k-instruct-q4 on Metal, showing prompt processing and token generation speeds of 1003.01 and 74.66 tokens per second respectively](../../assets/posts/understanding-apples-on-device-and-server-foundations-model-release/7d144795d99607b100d44bfa41cf0ad0-hu-716e412701c1e3ad.webp)

Apple’s 40% latency reduction on time-to-first-token on less powerful hardware is a big achievement. For token generation, llama.cpp does ~75 tokens/second, but again, this is on an M3 Max Macbook Pro and not an iPhone 15.

The speed of 30 tokens per second doesn’t provide much of an anchor to most readers; the important part is that it’s much faster than reading speed, so you aren’t sitting around waiting for the model to generate things. But this is just the starting speed. Apple also promises to deploy token speculation, a technique where a slower model guides how to get better output from a larger model. Judging by the [comments in the PR that implemented this in llama.cpp](https://github.com/ggerganov/llama.cpp/pull/2926), speculation provides 2-3x speedup over normal inference, so real speeds seen by consumers may be closer to 60 tokens per second.

## Benchmarks and marketing

There’s a lot of good and bad in Apple’s reported benchmarks. The models are clearly well done, but some of the marketing seems to focus on higher numbers rather than fair comparisons. To start with a positive note, Apple evaluated its models on human preference. This takes a lot of work and money but provides the most useful results.

Now, the bad: a few benchmarks are not exactly apples-to-apples (pun intended). For example, the graph comparing human satisfaction summarization compares Apple’s on-device model + adapter against a base model Phi-3-mini. While the on-device + adapter performance is indeed what a user would see, a fair comparison would have been Apple’s on-device model + adapter vs. Phi-3-mini + a similar adapter. Apple could have easily done this, but they didn’t.

![Bar charts of human satisfaction scores on the summarization feature benchmark for email and notification, comparing Apple On-Device + Adapter against Phi-3-mini](../../assets/posts/understanding-apples-on-device-and-server-foundations-model-release/cb8ff33e0539dd691120143d83096abf-hu-6c430e954d740c2c.webp)

*A benchmark comparing an Apple model + adapter to a base Phi-3-mini. A fairer comparison would be against Phi-3-mini + adapter.*

The “[Human Evaluation of Output Harmfulness](https://machinelearning.apple.com/research/introducing-apple-foundation-models#figure5)” and “[Human Preference Evaluation on Safety Prompts](https://machinelearning.apple.com/research/introducing-apple-foundation-models#figure6)” show that Apple is very concerned about the kind of content its model generates. Again, the comparison is not exactly apples-to-apples: [Mistral 7B was specifically released without a moderation mechanism (see the note at the bottom)](https://mistral.ai/news/announcing-mistral-7b/). However, the other models are fair game, as Phi-3-mini and Gemma claim extensive model safety procedures.

![Bar charts of human evaluation of output harmfulness violation rates for on-device and server models, showing Mistral-7B and Mixtral-8x22B far higher than the rest](../../assets/posts/understanding-apples-on-device-and-server-foundations-model-release/3374b30d285f5c509269495b8edaf58c.png)

*Mistral-7B does so poorly because it is explicitly **not** trained for harmfulness reduction, unlike the other competitors, which are fair game.*

Another clip from one of the WWDC videos really stuck with us. In it, it is implied that macOS Sequoia delivers large ML performance gains over macOS Sonoma. However, the comparison is really a full-weight float16 model versus a quantized model, and the performance gains are due to quantization.

![Side-by-side demo of a Text Generator app on macOS Sonoma versus macOS Sequoia, with Sequoia responding over 5 times faster and with almost 9 times peak memory savings](../../assets/posts/understanding-apples-on-device-and-server-foundations-model-release/7655d2007d9304035d8a94679b98cb76-hu-dfde7fc9e72b93d0.webp)

*The small print shows full weights vs. 4-bit quantization, but the big print makes it seem like macOS Sonoma versus macOS Sequoia.*

The [rest of the benchmarks](https://machinelearning.apple.com/research/introducing-apple-foundation-models#figure8) show impressive results in instruction following, composition, and summarization and are properly done by comparing base models to base models. These benchmarks correspond to high-level tasks like composing app actions to achieve a complex task (instruction following), drafting messages or emails (composition), and quickly identifying important parts of large documents (summarization).

## A commitment to on-device processing and vertical integration

Overall, Apple delivered a very impressive keynote from a UI/UX perspective and in terms of features immediately useful to end-users. The technical data release is not complete, but it is quite good for a company as secretive as Apple. Apple also emphasizes that complete vertical integration allows them to use AI to create a better device experience, which helps the end user.

Finally, an important part of Apple’s presentation that we had not touched on until now is its overall commitment to maintaining as much AI on-device as possible and ensuring data privacy in the cloud. This speaks to Apple’s overall position that **you are the customer, not the product**.

If you enjoyed this synthesis of Apple’s machine learning release, consider what we can do for your machine learning environment! We specialize in difficult, multidisciplinary problems that combine application and ML security. [Please contact us to know more.](https://www.trailofbits.com/contact/)
