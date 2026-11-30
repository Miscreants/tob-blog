---
title: "Specialized Zero-Knowledge Proof failures"
description: "Zero-knowledge (ZK) proofs are useful cryptographic tools that have seen an explosion of interest in recent years, largely due to their applications to cryptocurrency."
type: post
location: cryptography/zero-knowledge
alsoIn: [cryptography/applied, vulnerabilities/disclosures]
authors: ["Opal Wright"]
date: 2022-11-29
featured: false
---

Zero-knowledge (ZK) proofs are useful cryptographic tools that have seen an explosion of interest in recent years, largely due to their applications to cryptocurrency. The fundamental idea of a ZK proof is that a person with a secret piece of information (a cryptographic key, for instance) can prove something about the secret without revealing the secret itself. Cryptocurrencies are using ZK proofs for all sorts of fun things right now, including anonymity, transaction privacy, and “roll-up” systems that help increase the efficiency of blockchains by using ZK proofs to batch transactions together. ZK proofs are also being used in more general ways, such as allowing security researchers to prove that they know how to exploit a software bug without [revealing information about the bug](/company/reinventing-vulnerability-disclosure-using-zero-knowledge-proofs/).

As with most things in cryptography, though, it’s hard to get everything right. This blog post is all about a pair of bugs in some special-purpose ZKP code that allow ne’er-do-wells to trick some popular software into accepting invalid proofs of impossible statements. That includes “proving” the validity of invalid inputs to a group signature. This, in turn, can lead to invalid signatures. In blockchain systems that use threshold signatures, like ThorChain and Binance, this could allow an attacker to prevent targeted transactions from completing, creating a denial-of-service attack– against the chain as a whole or against specific participants.

## Background on discrete log proofs

One specialized ZK proof is a discrete logarithm proof of knowledge. Suppose Bob provides Alice with an RSA modulus `*N = PQ*`, where `*P*` and `*Q*` are very large primes known only to Bob, and Bob wants to prove to Alice that he knows a secret exponent `*x*` such that `*s ≡ t<sup>x</sup>* (*mod N*).` That is, `*x*` is the discrete logarithm of `*s*` with respect to base `*t*`, and he wants to prove that he knows `*x*` without revealing anything about it.

The protocol works as follows:

-   First, Bob and Alice agree on a security parameter `*k*`, which is a positive integer that determines how many iterations of the protocol to perform. In practice, this is usually set to `*k = 128*`.
-   Second, Bob randomly samples `*a<sub>i</sub>*` from `*Z<sub>Φ(N)</sub>*` for `*i*=1,2,…,*k*,` computes corresponding values `*α<sub>i</sub> = t<sup>a<sub>i</sub></sup> (mod N)*`, and sends `*α1,α2,…,α<sub>k</sub>*` to Alice.
-   Third, Alice responds with a sequence of random bits `*c<sub>1</sub>,c<sub>2</sub>,…,c<sub>k</sub>*`.
-   Fourth, Bob computes `*z<sub>i</sub> = a<sub>i</sub> + c<sub>i</sub>x*` and sends `*z<sub>1</sub>,z<sub>2</sub>,…,z<sub>k</sub>*` to Alice.
-   Finally, Alice checks that `*t<sup>z<sub>i</sub></sup> ≡ α<sub>i</sub>s<sup>c<sub>i</sub></sup> (mod N)*` for all `*i = 1,2,…,k*`. If all the checks pass, she accepts the proof and is confident that Bob really knows `*x*`. Otherwise, she rejects the proof—Bob may be cheating!

## Why it works

Suppose Bob doesn’t know `*x*`. For each `*i*`, Bob has two ways to attempt to fool Alice: one if he thinks Alice will pick `*c<sub>i</sub> = 0*`, and one if he thinks Alice will pick `*c<sub>i</sub> = 1*`.

If Bob guesses that Alice will select `*c<sub>i</sub> = 0*`, he can select a random `*a<sub>i</sub> ∈ Z<sub>N</sub>*` and send Alice `*α<sub>i</sub> = t<sup>a<sub>i</sub></sup> mod N*`. If Alice selects `*c<sub>i</sub> = 0*`, Bob sends Alice `*z<sub>i</sub> = a<sub>i</sub>*`, and Alice sees that `*t<sup>z<sub>i</sub></sup> ≡ t<sup>a<sub>i</sub></sup> ≡ α<sub>i</sub>s<sup>0</sup> ≡ α<sub>i</sub> (mod N)*` and accepts the `*i*`\-th iteration of the proof. On the other hand, if Alice selects `*c<sub>i</sub> = 1*`, Bob needs to compute `*z<sub>i</sub>*` such that `*t<sup>z<sub>i</sub></sup> ≡ t<sup>a<sub>i</sub></sup>s (mod N)*`. That is, he needs to find the discrete logarithm of `*t<sup>a<sub>i</sub></sup>s*`, which is equal to `*a<sub>i</sub> + x*`. However, Bob doesn’t know `*x*`, so he can’t compute a `*z<sub>i</sub>*` that will pass Alice’s check.

On the other hand, if Bob guesses that Alice will select `*c<sub>i</sub> = 1*`, he can select a random `*a<sub>i</sub> ∈ Z<sub>N</sub>*` and send Alice `*α<sub>i</sub> = t<sup>a<sub>i</sub></sup>s<sup>−1</sup> (mod N)*`. If Alice selects `*c<sub>i</sub> = 1*`, Bob sends Alice `*z<sub>i</sub> = a<sub>i</sub>.*` Alice sees that `*t<sup>z<sub>i</sub></sup> ≡ t<sup>a<sub>i</sub></sup>*` and `*t<sup>a<sub>i</sub></sup>≡ α<sub>i</sub>s ≡ t<sup>α<sub>i</sub></sup>s<sup>−1</sup>s ≡ t<sup>a<sub>i</sub></sup> (mod N)*`, and accepts the `*i*`\-th iteration of the proof. But if Alice selects `*c<sub>i</sub> = 0*`, Bob needs to compute `*z<sub>i</sub>*` such that `*t<sup>z<sub>i</sub></sup> ≡ t<sup>a<sub>i</sub></sup>s<sup>−1</sup> (mod N)*`, which would be `*z<sub>i</sub> = a<sub>i</sub> − x*`. But again, since Bob doesn’t know `*x*`, he can’t compute a `*z<sub>i</sub>*` that will pass Alice’s check.

The trick is, each of Bob’s guesses only has a 50 percent chance of being right. If any one of Bob’s `*k*` guesses for Alice’s `*c<sub>i</sub>*` values are wrong, Alice will reject the proof as invalid. If Alice is choosing her `*c<sub>i</sub>*` values randomly, that means Bob’s chances of fooling Alice are about 1 in 2`*<sup>k</sup>*`.

Typically, Alice and Bob will use parameters like `*k = 128*`. Bob has a better chance of hitting the Powerball jackpot four times in a row than he does of guessing all `*c1,c2,…,c128*` correctly.

In the case of a *non-interactive* proof, as we’ll see in the code below, we don’t rely on Alice to pick the values `*c<sub>i</sub>*`. Instead, Bob and Alice each compute a hash of all the values relevant to the proof: `*c = Hash(N ∥ s ∥ t ∥ α<sub>1</sub> ∥ … ∥ α<sub>k</sub>)*`. The bits of `*c*` are used as the `*c<sub>i</sub>*` values. This is called the [Fiat-Shamir transform](/cryptography/zero-knowledge/serving-up-zero-knowledge-proofs/). It’s certainly possible to get the Fiat-Shamir transform [wrong](/cryptography/zero-knowledge/part-1-coordinated-disclosure-of-vulnerabilities-affecting-girault-bulletproofs-and-plonk/), with some [pretty nasty consequences](/cryptography/zero-knowledge/the-frozen-heart-vulnerability-in-bulletproofs/), but the bugs discussed in this article will not involve Fiat-Shamir failures.

## The code

Our proof structure and verification code come from `tss-lib`, written by the folks at Binance. We came across this code while reviewing other software, and the Binance folks were super responsive when we flagged this issue for them.

To start with, we have our `Proof` structure:

```go
type (
    Proof struct {
        Alpha,
        T [Iterations]*big.Int
    }
)
```

This is a fairly straightforward structure. We have two arrays of large integers, `Alpha` and `T`. These correspond, respectively, to the `*α<sub>i</sub>*` and `*z<sub>i</sub>*` values in the mathematical description above. It’s notable that the `Proof` structure does *not* incorporate the modulus `*N*` or the values `*s*` and `*t*`.

```go
func (p *Proof) Verify(h1, h2, N *big.Int) bool {
    if p == nil {
        return false
    }
    modN := common.ModInt(N)
    msg := append([]*big.Int{h1, h2, N}, p.Alpha[:]...)
    c := common.SHA512_256i(msg...)
    cIBI := new(big.Int)
    for i := 0; i < Iterations; i++ {
        if p.Alpha[i] == nil || p.T[i] == nil {
            return false
        }
        cI := c.Bit(i)
        cIBI = cIBI.SetInt64(int64(cI))
        h1ExpTi := modN.Exp(h1, p.T[i])
        h2ExpCi := modN.Exp(h2, cIBI)
        alphaIMulH2ExpCi := modN.Mul(p.Alpha[i], h2ExpCi)
        if h1ExpTi.Cmp(alphaIMulH2ExpCi) != 0 {
            return false
        }
    }
    return true
}
```

This code actually *implements* the verification algorithm. The arguments `h1` and `h2` correspond to `*t*` and `*s*`, respectively. First, it computes the challenge value `*c*`. Then, for each bit `*c<sub>i</sub>*` of `*c*`, it computes:

![Equations for h1ExpTi and alphaIMulH2ExpCi computed for each bit of the challenge c](../../assets/posts/specialized-zero-knowledge-proof-failures/482754077e896cbe9437038148e3dc4b-hu-ee97499677b6ef75.webp)

If `*h1ExpTi ≠ alphaIMulH2ExpCi*` for any `*0 < i ≤ k*`, the proof is rejected. Otherwise, it is accepted.

## The issue

The thing to notice is that the `Verify` function doesn’t do any sort of check to validate `h1`, `h2`, or any of the elements of `p.Alpha` or `p.T`. A lack of validity checks means we can trigger all sorts of fun edge cases. In particular, when it comes to logarithms and exponential relationships, it’s important to look out for zero. Recall that, for any `*x ≠ 0*`, we have `*0<sup>x</sup> = 0*`. Additionally, for any *`x`*, we have `*0 ∙ x = 0*`. We are going to exploit these facts to force the equality check `*h1ExpTi = alphaIMulH2ExpCi*` to always pass.

## The first impossible thing: Base-0 Discrete Logs

Suppose Bob creates a `Proof` structure `p` with the following values:

-   All elements of `p.T` are positive (that is, `*z<sub>i</sub> > 0*` for all `*i*`)
-   All elements of `p.Alpha` are set to 0 (that is, `*α<sub>i</sub> = 0*` for all `*i*`)

Now consider a call to the `Verify` function with the following parameters:

-   `N` is the product of two large primes
-   `h1` set to any integer (that is, `*s*` is unconstrained)
-   `h2` set to 0 (that is, `*t = 0*`)

The `Verify` function will check that `*t<sup>z<sub>i</sub></sup> ≡ α<sub>i</sub>s<sup>c<sub>i</sub></sup> (mod N)*`. On the right hand side of the relationship, `*α<sub>i</sub> = 0*` forces `*α<sub>i</sub>s<sup>c<sub>i</sub></sup>= 0*`. On the left hand side of the equation, `*t<sup>z<sub>i</sub></sup> = 0<sup>z<sub>i</sub></sup> = 0*` because `*z<sub>i</sub> > 0*`. Thus, the `Verify` function sees that `*0 = 0*`, and accepts the proof as valid. Recall that the proof is meant to demonstrate that Bob knows the discrete log of `*s*` with respect to `t`. In this case, the `Verifier` routine will believe that Bob knows an integer `*x*` such that `*s ≡ 0<sup>x</sup> (mod N)*` for any `*s*`. But if `*s ∉*` {0,1}, that’s impossible!

## The fix

Preventing this problem is straightforward: validate that `h2` and the elements of `p.Alpha` are all non-zero. As a matter of practice, it is a good idea to validate *all* cryptographic values provided by another party, ensuring that, for example, elliptic curve points lie on a curve and that integers fall within their appropriate intervals and satisfy any multiplicative properties. In the case of this proof, such validation would include checking that `h1`, `h2`, and `p.Alpha` are non-zero, relatively prime to `N`, and fall within the interval \[1,*N*). It would also be a good idea to ensure that `N` passes some basic checks (such as a bit length check).

## Proof of encryption of a discrete log

In some [threshold signature protocols](https://eprint.iacr.org/2017/552.pdf), one of the steps in the signature process involves proving two things simultaneously about a secret integer `*x*` that Bob knows:

-   That `*X = R<sup>x</sup>*`, where `*X*` and `*R*` are in an order-`*q*` group `*G*` (typically, `*G*` will be the multiplicative group of integers for some modulus, or an elliptic curve group)
-   That a ciphertext `*c = PaillierEnc<sub>N</sub>*(*x*,*r*)` for some randomization value `*r ∈ Z<sup>⋆</sup><sub>N</sub>*` and Bob’s public key *N*. That is, `*c = (N + 1)<sup>x</sup>r<sup>N</sup> (mod N<sup>2</sup>)*`.

(Just for clarity: *G* is typically specified alongside a maximal-order group generator `*g ∈ G*`. It doesn’t get used directly in the protocol, but it does get integrated into a hash calculation – it doesn’t affect the proof, so don’t worry about it too much.)

Proving this consistency between the ciphertext `*c*` and the discrete logarithm of *X* ensures that Bob’s contribution to an elliptic curve signature is the same value he contributed at an earlier point in the protocol. This prevents Bob from contributing bogus *X* values that lead to invalid signatures.

As part of the key generation, a set of “proof parameters” are generated, including a semiprime modulus *Ñ* (whose factorization is unknown to Alice and Bob), as well as *h*<sub>1</sub> and *h*<sub>2</sub>, both coprime to *Ñ*.

Bob begins by selecting uniform random values `*α←<sup>$</sup>Z<sub>q<sup>3</sup></sub>,β←<sup>$</sup>Z<sup>*</sup><sub>N</sub>,γ←<sup>$</sup>Z<sub>q<sup>3Ñ</sup></sub> and ρ←<sup>$</sup>Z<sub>q<sup>3Ñ</sup></sub>.*`

Bob then computes:

![Equations for u, z, v, and w computed by Bob in the Paillier discrete log proof](../../assets/posts/specialized-zero-knowledge-proof-failures/fcfd5412f6d168ad11ab4c9546681fd3-hu-a54bb3c53feebb60.webp)

Finally, Bob computes a Fiat-Shamir challenge value `*e = Hash(N,Ñ,h<sub>1</sub>,h<sub>2</sub>,g,q,R,X,c,u,z,v,w)*` and the challenge response values:

![Equations for the challenge response values s, s1, and s2](../../assets/posts/specialized-zero-knowledge-proof-failures/b1709981b0c6815ccd1aca9716b81850-hu-103f7c82eaba188c.webp)

Note that `*s<sub>1</sub>*` and `*s<sub>2</sub>*` are computed not modulo any value, but over the integers. Bob then sends Alice the proof π<sub>PDL</sub>\=\[`*z,e,s,s<sub>1</sub>,s<sub>2</sub>*`\].

Alice, upon receiving π<sub>PDL</sub>, first checks that `*s<sub>1</sub> ≤ q<sup>3</sup>*`; if this check fails, she rejects the proof as invalid. She then computes:

![Equations computed by Alice for u-hat, v-hat, and w-hat](../../assets/posts/specialized-zero-knowledge-proof-failures/88433682c907e9ea24fc8ec9cc74d088-hu-42e232ef2984fa17.webp)

Finally, Alice computes:

![Equation for the recomputed challenge value e-hat as a hash of the proof parameters](../../assets/posts/specialized-zero-knowledge-proof-failures/4862dfa8a75db22914d6b6b1c23c686e-hu-d70c98b87ec4811f.webp)

If `*e ≠ ê*`, she rejects <*π<sub>PDL</sub>* as invalid. Otherwise, she accepts *π<sub>PDL</sub>* as valid.

## Why the encryption proof works

First, let’s make sure that a valid proof will validate:

![Derivation showing that u-hat, v-hat, and w-hat equal u, v, and w for a valid proof](../../assets/posts/specialized-zero-knowledge-proof-failures/bdfe8fc2528de78eebcfa9ad820aeb99-hu-1140fdee9dd5d0fc.webp)

Because *u* (with a hat), *v* (with a hat) and *w* (with a hat), match *u*, *v*, and *w* (respectively), we will have `*ê, = e*`, and the proof will validate.

To understand how Bob is prevented from cheating, read [this paper](https://www.iacr.org/archive/crypto2001/21390136.pdf) and [section 6 of this paper](https://eprint.iacr.org/2017/552.pdf).

## The code (encryption proof)

The following code is taken from the `kryptology` library’s [Paillier discrete log proof implementation](https://github.com/coinbase/kryptology/blob/60eddc570c2690d99728c5e2bdfb80e436340193/pkg/tecdsa/gg20/proof/pdl.go#L243). Specifically, the following code is used to compute v (with a hat):

```go
func (p PdlProof) vHatConstruct(pv *PdlVerifyParams) (*big.Int, error) {
    // 5. \hat{v} = s^N . (N + 1)^s_1 . c^-e mod N^2

    // s^N . (N + 1)^s_1 mod N^2
    pedersenInc, err := inc(p.s1, p.s, pv.Pk.N)
    if err != nil {
        return nil, err
    }

    cInv, err := crypto.Inv(pv.C, pv.Pk.N2)
    if err != nil {
        return nil, err
    }
    cInvToE := new(big.Int).Exp(cInv, p.e, pv.Pk.N2)
    vHat, err := crypto.Mul(pedersenInc, cInvToE, pv.Pk.N2)
    if err != nil {
        return nil, err
    }
    return vHat, nil
}
```

The calling function, `Verify`, uses `vHatConstruct` to compute the *v* (with a hat) value described above. In a valid proof, everything should work out just fine.

## The issue (encryption proof)

In an *invalid* proof, things do not work out just fine. In particular, it is possible for Bob to set `*v = s = 0*` . When this happens, the value of `*c*` is irrelevant: Alice winds up checking that v (with a hat) `*= 0<sup>N</sup> ∙ (N+1)<sub>s<sub>1</sub> ∙ c<sup>−e</sup> = 0 = v&lt;/e,&gt;</sub>*`, and accepts the result.

## The second impossible thing: Arbitrary Ciphertexts

By exploiting the `*v (with a hat) = s = 0*` issue, Bob can prove that he knows *x* such that `*X = R<sup>x</sup>*`, but simultaneously “prove” to Alice that *any* value for `*c ≠ 0*` is a valid ciphertext for *x*. Bob doesn’t even need to know the factorization of *N*. Once again, Bob has “proved” the impossible!

This forgery has real security implications. In particular, being able to forge this proof allows Bob to sabotage the threshold signature protocol *without being detected*. In some systems, this could be used to prevent valid transactions from being performed.

It is worth noting: the specific case of `*c = 0*` *will be detected* as an error. The line `cInv, err := crypto.Inv(pv.C, pv.Pk.N2)` attempts to invert `*c*` modulo `*N<sup>2</sup>*`. When `*c = 0*`, this function will return an error, causing the `vHatConstruct` function to return an error in turn.

## The fix (encryption proof)

Again, this can be prevented by better input validation. Basic validation of the proof would involve checking that *z* and *s* are in `Z<sup>*</sup><sub>N</sub>`. That is, checking that `*gcd(z,N) = gcd(s,N) = 1*`, which forces `*z* ≠ *0*` and `*s* ≠ *0*`. Additionally, there should be checks to ensure `*s<sub>1</sub> ≠ 0*` and `*s<sub>2</sub> ≠ 0*`.

## Risks and disclosure

### The risk

These bugs were found in repositories that implement the GG20 threshold signature scheme. If attackers exploit the ciphertext malleability bug, they can “prove” the validity of invalid inputs to a group signature, leading to invalid signatures. If a particular blockchain relies on threshold signatures, this could allow an attacker to prevent targeted transactions from completing.

### Disclosure

We have reported the issues with `tss-lib` to Binance, who promptly fixed them. We have also reached out to numerous projects that rely on `tss-lib` (or, more commonly, forks of `tss-lib`). This includes ThorChain, who have also fixed the code; Joltify and SwipeChain rely directly on the ThorChain fork. Additionally, Keep Networks maintains their own fork of tss-lib; they have integrated fixes.

The issue with `kryptology` has been reported to Coinbase. The `kryptology` project on GitHub has since been archived. We were not able to identify any current projects that rely on the library’s threshold signature implementation.

## The moral of the story

In the end, this is a cryptographic failure stemming from a *completely understandable* data validation oversight. Values provided by another party should always be checked against all applicable constraints before being used. Heck, values *computed* from values provided by another party should always be checked against all applicable constraints.

But if you look [at mathematical descriptions of these ZK proofs](https://eprint.iacr.org/2021/060), or even well-written [pseudocode](https://github.com/coinbase/kryptology/blob/master/docs/Coinbase_Pseudocode_v5.pdf), where are these constraints spelled out? These documents describe the algorithms mathematically, not concretely. You see steps such as `*β←<sup>$</sup>Z<sup>*</sup><sub>N</sub>*`, followed later by `*v = (N + 1)<sup>α</sup>β<sup>N</sup> (mod N<sup>2</sup>)*`. From a mathematical standpoint, it’s understood that `*v*` is in `*Z<sup>*</sup><sub>N<sup>2</sup></sub>*`, and thus *`v ≠ 0`*. From a programming standpoint, though, there’s no explicit indication that there’s a constraint to check on `*v*`.

Trail of Bits maintains a resource guide for ZK proof systems at [zkdocs.com](https://www.zkdocs.com/). These types of issues are one of our primary motivations for such guidance—translating mathematical and theoretical descriptions into software is a difficult process. Admittedly, some of our own descriptions could explain these checks more clearly; we’re hoping to have that fixed in an upcoming release.

One piece of guidance that Trail of Bits likes to give auditors and cryptographers is to look out for two special values: 0 and 1 (as well as their analogues, like the point at infinity). Bugs related to 0 or its analogues have caused problems in the past (for instance, in [Java’s ECDSA signature verification](https://neilmadden.blog/2022/04/19/psychic-signatures-in-java/) and in [strongSwan (CVE-2012-2388)](https://www.strongswan.org/blog/2012/05/31/strongswan-4.6.4-released-\(cve-2012-2388\).html)). In this case, a failure to check for 0 leads to two separate bugs that allow attackers in a threshold signature scheme to lead honest parties down a rabbit hole.
