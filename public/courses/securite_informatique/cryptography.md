# Applied cryptography

> Objectives: choose between symmetric and asymmetric encryption, store passwords correctly, and describe how TLS 1.3 protects a connection.

Cryptography is the mathematical foundation of all computer security. It makes it possible to encrypt, sign and verify the integrity of data.

## Symmetric encryption

A single key is used both to encrypt and to decrypt. It is fast and ideal for large volumes of data. Main problem: how do you exchange the key securely?

### AES: Advanced Encryption Standard

AES has been the world standard since 2001. Its variants depend on the key size:

- **AES-128**: 128 bits, secure, good performance
- **AES-256**: 256 bits, the currently recommended standard
- **AES-GCM**: authenticated mode, guarantees confidentiality AND integrity

### Algorithms to avoid

- **DES** (56 bits): broken since 1999, never use it
- **3DES**: disallowed by NIST for encryption after 2023, replace it with AES
- **RC4**: vulnerable, forbidden in TLS since RFC 7465

---

## Asymmetric encryption (PKI)

A pair of mathematically linked keys: the **public key** (which can be shared freely) and the **private key** (kept secret). It solves the key exchange problem of symmetric encryption.

### RSA

Based on the difficulty of factoring large integers. Recommended sizes: **RSA-2048 minimum**, RSA-4096 for maximum security. RSA-1024 is no longer considered safe.

### Elliptic curves (ECC)

More efficient than RSA for equivalent security. An ECDSA-256 key offers security comparable to RSA-3072.

### Ed25519

A modern algorithm based on the Curve25519 curve. Recommended for SSH and digital signatures. Very fast and resistant to timing attacks.

```bash
# Generate an Ed25519 key pair for SSH
ssh-keygen -t ed25519 -C "user@machine" -f ~/.ssh/id_ed25519

# Generate an RSA-4096 pair
openssl genrsa -out private.pem 4096
openssl rsa -in private.pem -pubout -out public.pem
```

---

## Hash functions

A one-way transformation of data into a fixed-size fingerprint. Essential properties: **deterministic**, collision resistance, avalanche effect (1 changed bit = a completely different hash).

### SHA-2 and SHA-3

- **SHA-256**: the current standard, used in Bitcoin and in TLS certificates
- **SHA-512**: 512-bit version, stronger
- **SHA-3**: a family with a different internal design (SHA-2 itself is not broken)

### Password hashing

Passwords are not encrypted, they are hashed with functions specially designed to be slow:

- **bcrypt**: standard since 1999, still secure
- **Argon2id**: winner of the 2015 Password Hashing Competition, recommended in 2024
- **scrypt**: resistant to hardware attacks (GPU/ASIC)

A **salt** is a random value stored next to each hash and mixed into the password before hashing: two users with the same password get different hashes, and precomputed tables become useless.

### Never use for passwords

MD5 and SHA-1 are **cryptographically broken** and must never be used to store passwords. MD5 should only be used as a non-secure checksum.

---

## TLS: Transport Layer Security

TLS is the protocol that secures HTTPS, email and most modern communications.

### TLS 1.3: how it works

TLS 1.3 (2018) simplifies and strengthens its predecessor. The negotiation takes a single round trip instead of two.

#### 1. Client Hello

The client sends the supported cipher suites, a random number, and its ephemeral Diffie-Hellman public key.

#### 2. Server Hello and Certificate

The server chooses the cipher suite and sends its X.509 certificate signed by a certificate authority (CA), along with its own ephemeral DH key.

#### 3. ECDHE key exchange

Both parties independently compute the same shared secret thanks to Diffie-Hellman. The key never travels over the network.

#### 4. Encrypted session

All communication is encrypted with AES-256-GCM or ChaCha20-Poly1305. **Perfect Forward Secrecy** is guaranteed thanks to the ephemeral keys.

### Checking a TLS certificate

```bash
# Inspect a server's certificate
echo | openssl s_client -connect google.com:443 2>/dev/null | openssl x509 -text -noout

# Check the validity dates
echo | openssl s_client -connect google.com:443 2>/dev/null | openssl x509 -noout -dates
```

---

## Practical encryption with OpenSSL

```bash
# Encrypt a file with AES-256-CBC
openssl enc -aes-256-cbc -pbkdf2 -salt -in secret.txt -out secret.enc

# Decrypt
openssl enc -d -aes-256-cbc -pbkdf2 -in secret.enc -out secret.txt
# Compute the SHA-256 hash of a file
sha256sum file.iso

# Hash a string
echo -n "Hello World" | sha256sum
# a591a6d40bf420404a011733cfb7b190d62c65bf0bcda32b57b277d9ad9f146e  -
```

`openssl enc` cannot use GCM: CBC mode detects no tampering. For authenticated encryption of files, use a tool built on AES-GCM or ChaCha20-Poly1305, such as `age`.

---

## Practice: hashes

Work these out, type the answer and press **Check**.

```exercise
A SHA-256 hash is 256 bits long. Written in hexadecimal (4 bits per character), how many characters is it?
--- answer
64
--- explain
256 / 4 = 64 hexadecimal characters, whatever the size of the input.
--- hint
Divide 256 by 4.
```

```exercise
In asymmetric encryption, which of the two keys can be shared freely: the public or the private key?
--- answer
public
publique
--- explain
The public key is shared; only the private key must stay secret.
--- hint
One of them must stay secret.
```

```exercise
Making a symmetric key one bit longer multiplies the number of keys a brute-force attack must try by how many?
--- answer
2
twice
double
x2
×2
deux
deux fois
--- explain
Each extra bit doubles the number of possible keys: 2ⁿ becomes 2ⁿ⁺¹.
--- hint
A key of n bits has 2ⁿ possible values.
```


## Key takeaways: cryptography

- Symmetric encryption (AES) is fast but needs a shared key; asymmetric encryption solves the key exchange; TLS combines both.
- Store passwords with slow, salted hashes (Argon2id, bcrypt), never with MD5 or SHA-1.
- Avoid DES, 3DES, RC4 and RSA-1024; prefer authenticated modes such as AES-GCM.
- TLS 1.3 uses ephemeral keys, so past sessions stay safe (perfect forward secrecy).

## Quiz: cryptography

```quiz
How should passwords be stored?
- [ ] Encrypted with AES-256, so they can be recovered
- [ ] Hashed with SHA-256 or MD5
- [x] Hashed with a slow, salted function such as Argon2id or bcrypt
> Password hashes must be slow to compute so that guessing is expensive. Fast hashes like MD5 and SHA-256 are quickly brute-forced.
```

```quiz
What is the main advantage of asymmetric encryption over symmetric encryption?
- [ ] It is much faster
- [x] It avoids having to share a secret key in advance
- [ ] It does not need any key
> The public key can be shared openly; only the private key must stay secret. In practice, TLS uses asymmetric methods to agree on a key, then fast symmetric encryption for the data.
```

```quiz
What does Perfect Forward Secrecy guarantee?
- [ ] The server certificate can never expire
- [x] Recording traffic today and stealing the server's key later does not reveal past sessions
- [ ] Passwords are never transmitted
> Ephemeral keys are used for each session and then discarded, so one key compromise does not expose older traffic.
```

```quiz
What does the AES-GCM mode provide that a plain encryption mode does not?
- [x] Authenticated encryption: confidentiality and integrity
- [ ] A shorter key for the same security
- [ ] Protection against quantum computers
> GCM adds an authentication tag, so any tampering with the ciphertext is detected when decrypting.
```

```flashcard
Which algorithms should you avoid, and which kind of mode should you prefer?
---
Avoid DES, 3DES, RC4 and RSA-1024. Prefer authenticated modes such as AES-GCM.
```

```flashcard
Why does TLS combine symmetric and asymmetric encryption?
---
Asymmetric encryption solves the key exchange; symmetric encryption (such as AES) is fast, so it protects the data itself.
```

```explain
In your own words: why should passwords be stored with a slow, salted hash rather than encrypted or hashed with MD5?
---
A slow hash makes each guess expensive for an attacker who steals the database, and a salt gives every user a different hash, so precomputed tables are useless. Encryption is reversible if the key leaks, and MD5 is so fast that it is quickly brute-forced.
```
