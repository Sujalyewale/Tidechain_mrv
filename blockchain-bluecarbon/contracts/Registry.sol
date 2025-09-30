// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/AccessControl.sol";

// Updated interface to match CreditToken.sol
interface ICreditToken {
    function issueCredits(
        address to,
        uint256 amount,
        string calldata projectId,
        string calldata ipfsCID
    ) external;
}

/**
 * @title Registry
 * @dev Registry for carbon credit projects and verification evidence
 */
contract Registry is AccessControl {
    bytes32 public constant VERIFIER_ROLE = keccak256("VERIFIER_ROLE");

    ICreditToken public creditToken;

    struct Project {
        string id;
        address ngoAddress;
        string metadataCID; // IPFS hash of project metadata
        bool isRegistered;
        uint256 registeredAt;
    }

    struct Evidence {
        string projectId;
        string evidenceCID; // IPFS hash of evidence
        bytes32 metadataHash; // hash of EXIF/metadata for fraud check
        address submitter;
        uint256 submittedAt;
        uint256 approvalCount;
        bool creditsIssued;
    }

    // Project storage
    mapping(string => Project) public projects;
    mapping(string => Evidence[]) public projectEvidence;
    mapping(string => bool) public projectExists;

    // Prevent duplicate submissions: projectId => evidenceHash => bool
    mapping(string => mapping(bytes32 => bool)) public submittedEvidence;

    // Verifier approvals
    mapping(string => mapping(uint256 => mapping(address => bool))) public evidenceVerifiedBy;

    // Events
    event ProjectRegistered(
        string indexed projectId,
        address indexed ngoAddress,
        string metadataCID,
        uint256 timestamp
    );

    event EvidenceSubmitted(
        string indexed projectId,
        string evidenceCID,
        bytes32 metadataHash,
        address indexed submitter,
        uint256 timestamp
    );

    event VerificationRecorded(
        string indexed projectId,
        string evidenceCID,
        address indexed verifier,
        bool approved,
        uint256 timestamp
    );

    event FraudFlagged(
        string indexed projectId,
        string evidenceCID,
        string reason,
        address indexed flagger
    );

    constructor(address admin, address _creditToken) {
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        creditToken = ICreditToken(_creditToken);
    }

    function registerProject(
        string calldata projectId,
        address ngoAddress,
        string calldata metadataCID
    ) external onlyRole(DEFAULT_ADMIN_ROLE) {
        require(!projectExists[projectId], "Project already registered");

        projects[projectId] = Project({
            id: projectId,
            ngoAddress: ngoAddress,
            metadataCID: metadataCID,
            isRegistered: true,
            registeredAt: block.timestamp
        });

        projectExists[projectId] = true;

        emit ProjectRegistered(projectId, ngoAddress, metadataCID, block.timestamp);
    }

    // ✅ Updated to enforce NGO-only and prevent duplicates
    function submitEvidence(
        string calldata projectId,
        string calldata evidenceCID,
        bytes32 metadataHash
    ) external {
        require(projectExists[projectId], "Project not registered");

        // Only the assigned NGO can submit evidence
        Project storage project = projects[projectId];
        require(msg.sender == project.ngoAddress, "Only NGO can submit evidence");

        // Prevent duplicate submissions
        bytes32 evidenceHash = keccak256(abi.encodePacked(evidenceCID, metadataHash));
        require(!submittedEvidence[projectId][evidenceHash], "Duplicate evidence");
        submittedEvidence[projectId][evidenceHash] = true;

        Evidence memory newEvidence = Evidence({
            projectId: projectId,
            evidenceCID: evidenceCID,
            metadataHash: metadataHash,
            submitter: msg.sender,
            submittedAt: block.timestamp,
            approvalCount: 0,
            creditsIssued: false
        });

        projectEvidence[projectId].push(newEvidence);

        emit EvidenceSubmitted(projectId, evidenceCID, metadataHash, msg.sender, block.timestamp);
    }

    function verifyEvidence(
        string calldata projectId,
        uint256 evidenceIndex,
        bool approved
    ) external onlyRole(VERIFIER_ROLE) {
        require(projectExists[projectId], "Project not registered");
        require(evidenceIndex < projectEvidence[projectId].length, "Invalid evidence index");
        require(!evidenceVerifiedBy[projectId][evidenceIndex][msg.sender], "Already verified");

        evidenceVerifiedBy[projectId][evidenceIndex][msg.sender] = approved;

        Evidence storage evidence = projectEvidence[projectId][evidenceIndex];
        if (approved) {
            evidence.approvalCount++;
            if (evidence.approvalCount >= 2 && !evidence.creditsIssued) {
                evidence.creditsIssued = true;
                // Issue credits to project NGO
                creditToken.issueCredits(
                    projects[projectId].ngoAddress,
                    100, // Example amount, can be dynamic
                    projectId,
                    evidence.evidenceCID
                );
            }
        }

        emit VerificationRecorded(projectId, evidence.evidenceCID, msg.sender, approved, block.timestamp);
    }

    function flagFraud(
        string calldata projectId,
        string calldata evidenceCID,
        string calldata reason
    ) external onlyRole(VERIFIER_ROLE) {
        emit FraudFlagged(projectId, evidenceCID, reason, msg.sender);
    }

    function getProject(string calldata projectId) external view returns (Project memory) {
        require(projectExists[projectId], "Project not registered");
        return projects[projectId];
    }

    function getEvidenceCount(string calldata projectId) external view returns (uint256) {
        return projectEvidence[projectId].length;
    }
}
