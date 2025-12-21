pragma solidity ^0.8.24;

import { FHE, euint32, externalEuint32 } from "@fhevm/solidity/lib/FHE.sol";
import { ZamaEthereumConfig } from "@fhevm/solidity/config/ZamaConfig.sol";

contract FheSocialNode is ZamaEthereumConfig {
    
    struct SocialData {
        string name;                    
        euint32 encryptedValue;        
        uint256 publicValue1;          
        uint256 publicValue2;          
        string description;            
        address creator;               
        uint256 timestamp;             
        uint32 decryptedValue; 
        bool isVerified; 
    }
    

    mapping(string => SocialData) public socialData;
    
    string[] public socialIds;
    
    event SocialDataCreated(string indexed socialId, address indexed creator);
    event DecryptionVerified(string indexed socialId, uint32 decryptedValue);
    
    constructor() ZamaEthereumConfig() {
    }
    
    function createSocialData(
        string calldata socialId,
        string calldata name,
        externalEuint32 encryptedValue,
        bytes calldata inputProof,
        uint256 publicValue1,
        uint256 publicValue2,
        string calldata description
    ) external {
        require(bytes(socialData[socialId].name).length == 0, "Social data already exists");
        
        require(FHE.isInitialized(FHE.fromExternal(encryptedValue, inputProof)), "Invalid encrypted input");
        
        socialData[socialId] = SocialData({
            name: name,
            encryptedValue: FHE.fromExternal(encryptedValue, inputProof),
            publicValue1: publicValue1,
            publicValue2: publicValue2,
            description: description,
            creator: msg.sender,
            timestamp: block.timestamp,
            decryptedValue: 0,
            isVerified: false
        });
        
        FHE.allowThis(socialData[socialId].encryptedValue);
        
        FHE.makePubliclyDecryptable(socialData[socialId].encryptedValue);
        
        socialIds.push(socialId);
        
        emit SocialDataCreated(socialId, msg.sender);
    }
    
    function verifyDecryption(
        string calldata socialId, 
        bytes memory abiEncodedClearValue,
        bytes memory decryptionProof
    ) external {
        require(bytes(socialData[socialId].name).length > 0, "Social data does not exist");
        require(!socialData[socialId].isVerified, "Data already verified");
        
        bytes32[] memory cts = new bytes32[](1);
        cts[0] = FHE.toBytes32(socialData[socialId].encryptedValue);
        
        FHE.checkSignatures(cts, abiEncodedClearValue, decryptionProof);
        
        uint32 decodedValue = abi.decode(abiEncodedClearValue, (uint32));
        
        socialData[socialId].decryptedValue = decodedValue;
        socialData[socialId].isVerified = true;
        
        emit DecryptionVerified(socialId, decodedValue);
    }
    
    function getEncryptedValue(string calldata socialId) external view returns (euint32) {
        require(bytes(socialData[socialId].name).length > 0, "Social data does not exist");
        return socialData[socialId].encryptedValue;
    }
    
    function getSocialData(string calldata socialId) external view returns (
        string memory name,
        uint256 publicValue1,
        uint256 publicValue2,
        string memory description,
        address creator,
        uint256 timestamp,
        bool isVerified,
        uint32 decryptedValue
    ) {
        require(bytes(socialData[socialId].name).length > 0, "Social data does not exist");
        SocialData storage data = socialData[socialId];
        
        return (
            data.name,
            data.publicValue1,
            data.publicValue2,
            data.description,
            data.creator,
            data.timestamp,
            data.isVerified,
            data.decryptedValue
        );
    }
    
    function getAllSocialIds() external view returns (string[] memory) {
        return socialIds;
    }
    
    function isAvailable() public pure returns (bool) {
        return true;
    }
}