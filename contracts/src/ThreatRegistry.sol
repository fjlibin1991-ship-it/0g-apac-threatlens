// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/// @title ThreatRegistry
/// @notice Main registry for submitting, updating, and flagging IOCs
/// @dev Stores IOCs on-chain with metadata, integrates with 0G Storage for fast queries
contract ThreatRegistry is Ownable, ReentrancyGuard {

    constructor(address initialOwner) Ownable(initialOwner) {}

    // IOC Types
    enum IOCType { IP, DOMAIN, HASH, URL, EMAIL }

    // IOC Status
    enum IOCStatus { PENDING, VALIDATED, FLAGGED, DISPUTED, INVALID }

    // IOC Structure
    struct IOC {
        bytes32 id;               // Unique hash of the IOC value
        IOCType iocType;          // Type of IOC
        string value;             // The actual IOC string (IP, domain, hash, etc.)
        uint256 confidenceScore; // AI-validated confidence (0-100)
        IOCStatus status;         // Current status
        address submitter;        // 0G Agent ID of submitter
        uint256 timestamp;       // Submission timestamp
        uint256 flags;            // Number of flags from community
        bytes32 metadataHash;     // Hash of additional metadata stored in 0G
    }

    // State variables
    mapping(bytes32 => IOC) public iocs;
    mapping(address => bytes32[]) public submitterIOCs;
    mapping(bytes32 => mapping(address => bool)) public flaggers;

    // Events
    event IOCSubmitted(
        bytes32 indexed id,
        IOCType indexed iocType,
        string value,
        address indexed submitter,
        uint256 timestamp
    );

    event IOCUpdated(
        bytes32 indexed id,
        uint256 confidenceScore,
        IOCStatus status,
        uint256 timestamp
    );

    event IOCFlagged(
        bytes32 indexed id,
        address indexed flagger,
        uint256 totalFlags,
        uint256 timestamp
    );

    event IOCStatusChanged(
        bytes32 indexed id,
        IOCStatus oldStatus,
        IOCStatus newStatus,
        uint256 timestamp
    );

    // Modifiers
    modifier iocExists(bytes32 _id) {
        require(iocs[_id].submitter != address(0), "IOC does not exist");
        _;
    }

    modifier notFlagged(bytes32 _id, address _flagger) {
        require(!flaggers[_id][_flagger], "Already flagged by this address");
        _;
    }

    /**
     * @notice Submit a new IOC
     * @param _iocType Type of IOC (0=IP, 1=DOMAIN, 2=HASH, 3=URL, 4=EMAIL)
     * @param _value The IOC value string
     * @param _metadataHash Hash of metadata stored in 0G Storage
     * @return id The unique identifier of the submitted IOC
     */
    function submitIOC(
        IOCType _iocType,
        string calldata _value,
        bytes32 _metadataHash
    ) external nonReentrant returns (bytes32 id) {
        // Validate input
        require(bytes(_value).length > 0, "IOC value cannot be empty");
        require(bytes(_value).length <= 2048, "IOC value too long");

        // Generate unique ID from hash of value + submitter + timestamp
        id = keccak256(abi.encodePacked(_value, msg.sender, block.timestamp));

        // Ensure no duplicate IOCs
        require(iocs[id].submitter == address(0), "IOC already exists");

        // Create IOC
        IOC memory newIOC = IOC({
            id: id,
            iocType: _iocType,
            value: _value,
            confidenceScore: 0,
            status: IOCStatus.PENDING,
            submitter: msg.sender,
            timestamp: block.timestamp,
            flags: 0,
            metadataHash: _metadataHash
        });

        iocs[id] = newIOC;
        submitterIOCs[msg.sender].push(id);

        emit IOCSubmitted(id, _iocType, _value, msg.sender, block.timestamp);

        return id;
    }

    /**
     * @notice Update an existing IOC (submitter only)
     * @param _id IOC identifier
     * @param _confidenceScore New AI-computed confidence score
     * @param _status New status
     * @param _metadataHash New metadata hash
     */
    function updateIOC(
        bytes32 _id,
        uint256 _confidenceScore,
        IOCStatus _status,
        bytes32 _metadataHash
    ) external iocExists(_id) nonReentrant {
        require(iocs[_id].submitter == msg.sender, "Not the submitter");
        require(_confidenceScore <= 100, "Confidence score max 100");

        IOCStatus oldStatus = iocs[_id].status;

        iocs[_id].confidenceScore = _confidenceScore;
        iocs[_id].status = _status;
        iocs[_id].metadataHash = _metadataHash;

        emit IOCUpdated(_id, _confidenceScore, _status, block.timestamp);
        emit IOCStatusChanged(_id, oldStatus, _status, block.timestamp);
    }

    /**
     * @notice Update IOC status (owner or AI agent)
     * @param _id IOC identifier
     * @param _status New status
     * @param _confidenceScore Updated confidence score
     */
    function updateIOCStatus(
        bytes32 _id,
        IOCStatus _status,
        uint256 _confidenceScore
    ) external iocExists(_id) onlyOwner nonReentrant {
        require(_confidenceScore <= 100, "Confidence score max 100");

        IOCStatus oldStatus = iocs[_id].status;
        iocs[_id].status = _status;
        iocs[_id].confidenceScore = _confidenceScore;

        emit IOCStatusChanged(_id, oldStatus, _status, block.timestamp);
        emit IOCUpdated(_id, _confidenceScore, _status, block.timestamp);
    }

    /**
     * @notice Flag an IOC as suspicious (community moderation)
     * @param _id IOC identifier
     */
    function flagIOC(bytes32 _id)
        external
        iocExists(_id)
        notFlagged(_id, msg.sender)
        nonReentrant
    {
        require(msg.sender != iocs[_id].submitter, "Cannot flag own IOC");

        flaggers[_id][msg.sender] = true;
        iocs[_id].flags++;

        emit IOCFlagged(_id, msg.sender, iocs[_id].flags, block.timestamp);

        // Auto-flag if too many community flags
        if (iocs[_id].flags >= 10 && iocs[_id].status == IOCStatus.VALIDATED) {
            iocs[_id].status = IOCStatus.FLAGGED;
            emit IOCStatusChanged(_id, IOCStatus.VALIDATED, IOCStatus.FLAGGED, block.timestamp);
        }
    }

    /**
     * @notice Get IOC by ID
     * @param _id IOC identifier
     * @return IOC struct
     */
    function getIOC(bytes32 _id) external view iocExists(_id) returns (IOC memory) {
        return iocs[_id];
    }

    /**
     * @notice Get all IOCs submitted by an address
     * @param _submitter Submitter address
     * @return Array of IOC IDs
     */
    function getSubmitterIOCs(address _submitter) external view returns (bytes32[] memory) {
        return submitterIOCs[_submitter];
    }

    /**
     * @notice Check if an address has flagged a specific IOC
     * @param _id IOC identifier
     * @param _flagger Flagger address
     * @return Boolean indicating if flagged
     */
    function hasFlagged(bytes32 _id, address _flagger) external view returns (bool) {
        return flaggers[_id][_flagger];
    }

    /**
     * @notice Get IOC count by status
     * @param _status Status to count
     * @return Count of IOCs with given status
     */
    function getIOCCountByStatus(IOCStatus _status) external view returns (uint256) {
        // Note: This requires iterating through all IOCs
        // In production, maintain a separate counter mapping
        revert("Not implemented - use events for counting");
    }

    /**
     * @notice Resolve a disputed IOC (called by DisputeResolver)
     * @param _id IOC identifier
     * @param _status Final status
     */
    function resolveDispute(bytes32 _id, IOCStatus _status) external onlyOwner iocExists(_id) {
        require(iocs[_id].status == IOCStatus.DISPUTED, "IOC not in dispute");

        IOCStatus oldStatus = iocs[_id].status;
        iocs[_id].status = _status;

        emit IOCStatusChanged(_id, oldStatus, _status, block.timestamp);
    }
}
