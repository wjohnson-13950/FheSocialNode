# Secret Social Graph

**Secret Social Graph** is a groundbreaking platform that empowers users to maintain their social connections on-chain while keeping their social structure completely private from third parties. Utilizing **Zama's Fully Homomorphic Encryption (FHE) technology**, this project enables a secure and confidential social graph that facilitates encrypted relationships and privacy-specific algorithms, redefining how we interact in the Web3 ecosystem.

## The Challenge of Privacy in Social Connections

In an era where data privacy concerns are at an all-time high, traditional social networks often expose user relationships and interactions, leading to data leaks and unauthorized access to personal information. Users are increasingly wary of how their social data is collected, shared, and exploited. The challenge remains: how can we foster social interactions on-chain without compromising privacy?

## Solving the Privacy Dilemma with FHE

Fully Homomorphic Encryption (FHE) provides a robust solution to this privacy crisis. Zama's open-source libraries, such as **Concrete** and **TFHE-rs**, integrate seamlessly into the Secret Social Graph project, allowing sensitive operations to be performed on encrypted data. This means that even while users engage in social interactions, the underlying data remains encrypted, safeguarding their social structure from external scrutiny. 

With FHE, users can confidently enjoy social benefits like friend recommendations and dynamic content feeds without fearing for their privacy.

## Core Functionalities

✨ **Key Features of Secret Social Graph**:

1. **Encrypted Follow Relationships**: Users can establish connections while ensuring their relationships remain confidential. No one else can see who follows whom.

2. **FHE-Based Mutual Friend Recommendations**: Utilizing advanced algorithms, the system recommends potential friends based on shared interests and relationships—all without revealing sensitive data.

3. **Privacy Dynamics Push Algorithm**: This feature allows users to receive updates and notifications without exposing their engagement patterns or interests.

4. **Homomorphic Reputation Aggregation**: Build and sustain user reputation without sacrificing confidentiality. The system accumulates social credits based on interactions while keeping the underlying data secure.

## Technology Stack

The Secret Social Graph leverages a modern tech stack to ensure robustness and privacy:

- **Zama FHE SDK (Concrete, TFHE-rs)**: The primary component for implementing FHE.
- **Node.js**: A runtime environment for server-side JavaScript.
- **Hardhat**: A development environment for Ethereum smart contracts.
- **React**: Front-end library for building user interfaces.
- **Solidity**: Smart contract programming language for Ethereum.

## Directory Structure

Here's a quick overview of the file structure for the **FheSocialNode** project:
FheSocialNode/
├── contracts/
│   └── FheSocialNode.sol
├── src/
│   ├── index.js
│   ├── App.js
│   └── components/
├── scripts/
├── test/
│   └── FheSocialNode.test.js
├── package.json
└── README.md

## Installation Guide

To set up the Secret Social Graph project on your local machine, follow these steps:

1. Ensure you have **Node.js** and **npm** installed. If not, please download and install them from the official Node.js website.
2. Navigate to the root directory of the project.
3. Run the following command to install the necessary dependencies, including Zama FHE libraries:bash
   npm install

**Note**: Do not use `git clone` or any URL to fetch the project. Always download the project files securely.

## Build & Run Instructions

Once you have completed the installation, you can easily build, test, and run the project:

1. **Compile the Smart Contracts**:bash
   npx hardhat compile

2. **Run Tests**:bash
   npx hardhat test

3. **Start the Development Server**:bash
   npm start

4. **Deploy the Smart Contracts**:bash
   npx hardhat run scripts/deploy.js

## Example Usage

Here's a simple example demonstrating how to utilize the FHE capabilities within the Secret Social Graph to create a new user and establish a confidential relationship:javascript
import { createUser, followUser } from './cryptoActions';

// Create a new user with encrypted attributes
const user = createUser('encrypted_username', 'encrypted_details');

// Follow another user in a secure manner
const follow = followUser(user.encryptedId, 'encrypted_friendId');

console.log('Follow action executed securely:', follow);

## Acknowledgements

### Powered by Zama

We extend our heartfelt gratitude to the Zama team for their pioneering efforts in the field of Fully Homomorphic Encryption. Their innovative open-source tools enable us to create confidential blockchain applications like Secret Social Graph, pushing the boundaries of privacy in digital social interactions.

---

With **Secret Social Graph**, reclaim your social privacy in the age of Web3 while still enjoying the benefits of connectedness. Join us in this exciting journey towards a secure social ecosystem, where your relationships are yours alone.