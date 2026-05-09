// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/// @title Reputation
/// @notice Tracks contributor reputation scores based on IOC submissions and quality
/// @dev Integrates with 0G Agent ID for identity management
contract Reputation is Ownable, ReentrancyGuard {

    constructor(address initialOwner) Ownable(initialOwner) {}

    // Reputation configuration
    uint256 public constant SCORE_PRECISION = 1000; // For fractional calculations
    uint256 public constant MIN_SCORE = 0;
    uint256 public constant MAX_SCORE = 10000; // 100.00 with precision
    uint256 public constant INITIAL_SCORE = 5000; // Start at 50.00

    // Reputation parameters
    uint256 public submitReward = 50;           // Base reward for submission
    uint256 public validationReward = 20;       // Reward for validated IOC
    uint256 public flagReward = 30;             // Reward for successful flag
    uint256 public penaltyMultiplier = 200;     // Penalties scaled by this

    // State variables
    mapping(address => uint256) public reputationScores;
    mapping(address => uint256) public totalSubmissions;
    mapping(address => uint256) public successfulSubmissions;
    mapping(address => uint256) public totalFlags;
    mapping(address => uint256) public successfulFlags;
    mapping(address => uint256) public lastUpdateTimestamp;
    mapping(address => bool) public registeredAgents;

    // Rank tiers
    enum Rank { BRONZE, SILVER, GOLD, PLATINUM, DIAMOND }
    
    mapping(address => Rank) public agentRanks;

    // Events
    event AgentRegistered(address indexed agent, uint256 initialScore);
    event ReputationUpdated(
        address indexed agent,
        int256 delta,
        uint256 newScore,
        string reason
    );
    event RankChanged(address indexed agent, Rank oldRank, Rank newRank);
    event RewardPaid(address indexed agent, uint256 amount, string reason);

    // Modifiers
    modifier registeredAgent(address _agent) {
        require(registeredAgents[_agent], "Agent not registered");
        _;
    }

    /**
     * @notice Register a new agent with initial reputation
     * @param _agent Agent address (0G Agent ID)
     */
    function registerAgent(address _agent) external onlyOwner {
        require(!registeredAgents[_agent], "Agent already registered");
        
        registeredAgents[_agent] = true;
        reputationScores[_agent] = INITIAL_SCORE;
        lastUpdateTimestamp[_agent] = block.timestamp;
        agentRanks[_agent] = Rank.BRONZE;

        emit AgentRegistered(_agent, INITIAL_SCORE);
    }

    /**
     * @notice Batch register agents
     * @param _agents Array of agent addresses
     */
    function batchRegisterAgents(address[] calldata _agents) external onlyOwner {
        for (uint256 i = 0; i < _agents.length; i++) {
            if (!registeredAgents[_agents[i]]) {
                this.registerAgent(_agents[i]);
            }
        }
    }

    /**
     * @notice Update reputation score after successful IOC submission
     * @param _agent Agent address
     * @param _confidenceScore Confidence score of the IOC (0-100)
     */
    function recordSubmission(address _agent, uint256 _confidenceScore)
        external
        registeredAgent(_agent)
        nonReentrant
    {
        require(_confidenceScore <= 100, "Invalid confidence score");

        totalSubmissions[_agent]++;
        successfulSubmissions[_agent]++;

        // Calculate reward based on confidence score
        // Higher confidence = higher reward
        uint256 confidenceMultiplier = (_confidenceScore * SCORE_PRECISION) / 100;
        uint256 reward = (submitReward * (SCORE_PRECISION + confidenceMultiplier)) / SCORE_PRECISION;

        int256 delta = int256(reward);
        reputationScores[_agent] = _updateScore(_agent, delta);

        // Check for rank update
        _checkRankUpdate(_agent);

        emit ReputationUpdated(_agent, delta, reputationScores[_agent], "IOC submission validated");
    }

    /**
     * @notice Record a failed/low-quality submission
     * @param _agent Agent address
     */
    function recordFailedSubmission(address _agent)
        external
        registeredAgent(_agent)
        nonReentrant
    {
        totalSubmissions[_agent]++;

        // Small penalty for failed submission
        uint256 penalty = submitReward / 4;
        int256 delta = -int256(penalty);

        reputationScores[_agent] = _updateScore(_agent, delta);
        _checkRankUpdate(_agent);

        emit ReputationUpdated(_agent, delta, reputationScores[_agent], "IOC submission rejected");
    }

    /**
     * @notice Record a successful flag
     * @param _agent Flagger address
     */
    function recordSuccessfulFlag(address _agent)
        external
        registeredAgent(_agent)
        nonReentrant
    {
        totalFlags[_agent]++;
        successfulFlags[_agent]++;

        int256 delta = int256(flagReward);
        reputationScores[_agent] = _updateScore(_agent, delta);

        emit ReputationUpdated(_agent, delta, reputationScores[_agent], "Successful flag");
    }

    /**
     * @notice Record a disputed flag (flag was wrong)
     * @param _agent Flagger address
     */
    function recordDisputedFlag(address _agent)
        external
        registeredAgent(_agent)
        nonReentrant
    {
        totalFlags[_agent]++;

        int256 delta = -int256(flagReward / 2);
        reputationScores[_agent] = _updateScore(_agent, delta);

        emit ReputationUpdated(_agent, delta, reputationScores[_agent], "Flag disputed");
    }

    /**
     * @notice Update score for dispute resolution participant
     * @param _agent Agent address
     * @param _winner Whether the agent voted correctly
     */
    function recordDisputeVote(address _agent, bool _winner)
        external
        registeredAgent(_agent)
        nonReentrant
    {
        if (_winner) {
            int256 delta = int256(validationReward * 2);
            reputationScores[_agent] = _updateScore(_agent, delta);
            emit ReputationUpdated(_agent, delta, reputationScores[_agent], "Correct dispute vote");
        } else {
            int256 delta = -int256(validationReward);
            reputationScores[_agent] = _updateScore(_agent, delta);
            emit ReputationUpdated(_agent, delta, reputationScores[_agent], "Incorrect dispute vote");
        }
    }

    /**
     * @notice Apply penalty (for malicious behavior)
     * @param _agent Agent address
     * @param _penaltyAmount Penalty amount
     */
    function applyPenalty(address _agent, uint256 _penaltyAmount)
        external
        onlyOwner
        registeredAgent(_agent)
        nonReentrant
    {
        uint256 penalty = (_penaltyAmount * penaltyMultiplier) / SCORE_PRECISION;
        int256 delta = -int256(penalty);

        reputationScores[_agent] = _updateScore(_agent, delta);

        emit ReputationUpdated(_agent, delta, reputationScores[_agent], "Penalty applied");
    }

    /**
     * @notice Stake bonus for high-reputation agents
     * @param _agent Agent address
     * @return Bonus multiplier
     */
    function getStakeBonus(address _agent) external view registeredAgent(_agent) returns (uint256) {
        uint256 score = reputationScores[_agent];
        
        if (score >= 9000) return 300; // 30% bonus
        if (score >= 7500) return 200; // 20% bonus
        if (score >= 5000) return 100; // 10% bonus
        return 0;
    }

    /**
     * @notice Get current reputation score with precision
     * @param _agent Agent address
     * @return Score with precision (divide by SCORE_PRECISION for actual value)
     */
    function getReputationScore(address _agent) external view registeredAgent(_agent) returns (uint256) {
        return reputationScores[_agent];
    }

    /**
     * @notice Get agent stats
     * @param _agent Agent address
     * @return submissions Total submissions
     * @return successful Successful submissions
     * @return flags Flags received
     * @return successfulFlags_ Successful flags
     */
    function getAgentStats(address _agent) external view registeredAgent(_agent) returns (
        uint256 submissions,
        uint256 successful,
        uint256 flags,
        uint256 successfulFlags_
    ) {
        return (
            totalSubmissions[_agent],
            successfulSubmissions[_agent],
            totalFlags[_agent],
            successfulFlags[_agent]
        );
    }

    /**
     * @notice Get agent rank
     * @param _agent Agent address
     * @return Current rank
     */
    function getAgentRank(address _agent) external view registeredAgent(_agent) returns (Rank) {
        return agentRanks[_agent];
    }

    /**
     * @notice Internal function to update score with bounds
     */
    function _updateScore(address _agent, int256 _delta) internal returns (uint256) {
        uint256 currentScore = reputationScores[_agent];
        int256 newScore = int256(currentScore) + _delta;

        // Enforce bounds
        if (newScore < int256(MIN_SCORE)) {
            newScore = int256(MIN_SCORE);
        } else if (newScore > int256(MAX_SCORE)) {
            newScore = int256(MAX_SCORE);
        }

        reputationScores[_agent] = uint256(newScore);
        lastUpdateTimestamp[_agent] = block.timestamp;

        return uint256(newScore);
    }

    /**
     * @notice Check and update rank based on current score
     */
    function _checkRankUpdate(address _agent) internal {
        Rank currentRank = agentRanks[_agent];
        Rank newRank = _calculateRank(reputationScores[_agent]);

        if (newRank != currentRank) {
            agentRanks[_agent] = newRank;
            emit RankChanged(_agent, currentRank, newRank);
        }
    }

    /**
     * @notice Calculate rank from score
     */
    function _calculateRank(uint256 _score) internal pure returns (Rank) {
        if (_score >= 9500) return Rank.DIAMOND;
        if (_score >= 8000) return Rank.PLATINUM;
        if (_score >= 6000) return Rank.GOLD;
        if (_score >= 4000) return Rank.SILVER;
        return Rank.BRONZE;
    }

    /**
     * @notice Set reward parameters (owner only)
     */
    function setRewards(
        uint256 _submitReward,
        uint256 _validationReward,
        uint256 _flagReward,
        uint256 _penaltyMultiplier
    ) external onlyOwner {
        submitReward = _submitReward;
        validationReward = _validationReward;
        flagReward = _flagReward;
        penaltyMultiplier = _penaltyMultiplier;
    }
}
