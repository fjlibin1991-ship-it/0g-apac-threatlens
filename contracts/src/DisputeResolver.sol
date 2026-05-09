// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";

/// @title DisputeResolver
/// @notice Stake-based dispute resolution for contested IOCs
/// @dev Voters stake tokens to participate, majority wins, losers lose stake
contract DisputeResolver is Ownable, ReentrancyGuard {

    constructor(address initialOwner) Ownable(initialOwner) {}

    // Dispute structure
    struct Dispute {
        bytes32 iocId;              // IOC being disputed
        address raisedBy;          // Who raised the dispute
        address originalSubmitter; // Original IOC submitter
        uint256 stakeAmount;       // Stake deposited by raiser
        uint256 createdAt;         // Timestamp
        uint256 votingEndsAt;      // When voting period ends
        uint256 totalVotesFor;     // Total votes FOR the IOC
        uint256 totalVotesAgainst; // Total votes AGAINST the IOC
        uint256 totalStakeFor;     // Total staked FOR
        uint256 totalStakeAgainst; // Total staked AGAINST
        DisputeStatus status;      // Current status
        bool resolved;             // Whether resolved
        bytes32 resolutionHash;    // Hash of resolution data
    }

    // Dispute status
    enum DisputeStatus { ACTIVE, VOTING, RESOLVED, EXPIRED, CANCELLED }
    enum VoteOption { AGAINST, FOR }  // AGAINST = IOC is invalid, FOR = IOC is valid

    // Voter info
    struct Voter {
        bool hasVoted;
        VoteOption vote;
        uint256 stakeAmount;
        bool claimed;
    }

    // Configuration
    uint256 public constant MIN_STAKE = 100 ether;      // Minimum stake to raise dispute
    uint256 public constant VOTING_PERIOD = 7 days;       // Voting duration
    uint256 public constant MIN_VOTERS = 3;               // Minimum voters required
    uint256 public constant SLASH_PERCENTAGE = 50;       // 50% of stake slashed for wrong vote

    // State variables
    mapping(bytes32 => Dispute) public disputes;
    mapping(bytes32 => mapping(address => Voter)) public voters;
    mapping(bytes32 => address[]) public disputeVoters;
    
    IERC20 public stakingToken;
    uint256 public protocolFeePercentage = 5; // 5% fee on disputes

    // Events
    event DisputeRaised(
        bytes32 indexed disputeId,
        bytes32 indexed iocId,
        address indexed raisedBy,
        uint256 stakeAmount,
        uint256 votingEndsAt
    );

    event VoteCast(
        bytes32 indexed disputeId,
        address indexed voter,
        VoteOption vote,
        uint256 stakeAmount
    );

    event DisputeResolved(
        bytes32 indexed disputeId,
        bool iocUpheld,
        uint256 totalStakeFor,
        uint256 totalStakeAgainst
    );

    event StakeClaimed(
        bytes32 indexed disputeId,
        address indexed claimer,
        uint256 amount,
        bool winnings
    );

    event StakeSlashed(
        bytes32 indexed disputeId,
        address indexed voter,
        uint256 slashedAmount
    );

    // Modifiers
    modifier disputeExists(bytes32 _disputeId) {
        require(disputes[_disputeId].raisedBy != address(0), "Dispute does not exist");
        _;
    }

    modifier disputeActive(bytes32 _disputeId) {
        require(disputes[_disputeId].status == DisputeStatus.ACTIVE || 
                disputes[_disputeId].status == DisputeStatus.VOTING, "Dispute not active");
        require(!disputes[_disputeId].resolved, "Dispute already resolved");
        _;
    }

    modifier hasNotVoted(bytes32 _disputeId) {
        require(!voters[_disputeId][msg.sender].hasVoted, "Already voted");
        _;
    }

    /**
     * @notice Set the staking token
     * @param _token Token address
     */
    function setStakingToken(IERC20 _token) external onlyOwner {
        stakingToken = _token;
    }

    /**
     * @notice Raise a new dispute for an IOC
     * @param _iocId IOC identifier
     * @param _originalSubmitter Original submitter address
     * @return disputeId Unique dispute identifier
     */
    function raiseDispute(bytes32 _iocId, address _originalSubmitter)
        external
        nonReentrant
        returns (bytes32 disputeId)
    {
        require(msg.sender != _originalSubmitter, "Cannot dispute own IOC");
        
        // Generate dispute ID
        disputeId = keccak256(abi.encodePacked(_iocId, msg.sender, block.timestamp));

        // Ensure no existing active dispute for this IOC
        require(disputes[disputeId].raisedBy == address(0), "Dispute already exists");

        // Transfer stake
        require(
            stakingToken.transferFrom(msg.sender, address(this), MIN_STAKE),
            "Stake transfer failed"
        );

        // Create dispute
        disputes[disputeId] = Dispute({
            iocId: _iocId,
            raisedBy: msg.sender,
            originalSubmitter: _originalSubmitter,
            stakeAmount: MIN_STAKE,
            createdAt: block.timestamp,
            votingEndsAt: block.timestamp + VOTING_PERIOD,
            totalVotesFor: 0,
            totalVotesAgainst: 0,
            totalStakeFor: 0,
            totalStakeAgainst: 0,
            status: DisputeStatus.ACTIVE,
            resolved: false,
            resolutionHash: bytes32(0)
        });

        emit DisputeRaised(disputeId, _iocId, msg.sender, MIN_STAKE, disputes[disputeId].votingEndsAt);

        return disputeId;
    }

    /**
     * @notice Vote on a dispute
     * @param _disputeId Dispute identifier
     * @param _vote Vote option (0 = AGAINST, 1 = FOR)
     * @param _stakeAmount Amount of tokens to stake (more = stronger vote weight)
     */
    function vote(bytes32 _disputeId, VoteOption _vote, uint256 _stakeAmount)
        external
        nonReentrant
        disputeActive(_disputeId)
        hasNotVoted(_disputeId)
    {
        Dispute storage dispute = disputes[_disputeId];
        
        // Update status to VOTING if first vote
        if (dispute.status == DisputeStatus.ACTIVE) {
            dispute.status = DisputeStatus.VOTING;
        }

        // Transfer stake
        require(
            stakingToken.transferFrom(msg.sender, address(this), _stakeAmount),
            "Stake transfer failed"
        );

        // Record vote
        voters[_disputeId][msg.sender] = Voter({
            hasVoted: true,
            vote: _vote,
            stakeAmount: _stakeAmount,
            claimed: false
        });

        disputeVoters[_disputeId].push(msg.sender);

        // Update totals
        if (_vote == VoteOption.FOR) {
            dispute.totalVotesFor++;
            dispute.totalStakeFor += _stakeAmount;
        } else {
            dispute.totalVotesAgainst++;
            dispute.totalStakeAgainst += _stakeAmount;
        }

        emit VoteCast(_disputeId, msg.sender, _vote, _stakeAmount);
    }

    /**
     * @notice Resolve a dispute (can be called by anyone after voting period)
     * @param _disputeId Dispute identifier
     * @param _iocUpheld True if IOC is upheld (valid), false if rejected
     */
    function resolve(bytes32 _disputeId, bool _iocUpheld)
        external
        nonReentrant
        disputeExists(_disputeId)
    {
        Dispute storage dispute = disputes[_disputeId];

        require(!dispute.resolved, "Already resolved");
        require(
            block.timestamp >= dispute.votingEndsAt || 
            dispute.totalVotesFor + dispute.totalVotesAgainst >= MIN_VOTERS * 10,
            "Voting period not ended and minimum voters not reached"
        );

        dispute.resolved = true;
        dispute.status = DisputeStatus.RESOLVED;

        // Store resolution
        dispute.resolutionHash = keccak256(abi.encodePacked(
            _iocUpheld,
            dispute.totalStakeFor,
            dispute.totalStakeAgainst,
            block.timestamp
        ));

        emit DisputeResolved(_disputeId, _iocUpheld, dispute.totalStakeFor, dispute.totalStakeAgainst);
    }

    /**
     * @notice Claim stake after dispute resolution
     * @param _disputeId Dispute identifier
     */
    function claimStake(bytes32 _disputeId) external nonReentrant disputeExists(_disputeId) {
        Dispute storage dispute = disputes[_disputeId];
        Voter storage voter = voters[_disputeId][msg.sender];

        require(dispute.resolved, "Dispute not resolved");
        require(voter.hasVoted, "Did not vote");
        require(!voter.claimed, "Already claimed");

        voter.claimed = true;

        // Determine winners and losers
        bool voterWon;
        if (dispute.totalStakeFor > dispute.totalStakeAgainst) {
            // IOC upheld, FOR voters win
            voterWon = (voter.vote == VoteOption.FOR);
        } else if (dispute.totalStakeAgainst > dispute.totalStakeFor) {
            // IOC rejected, AGAINST voters win
            voterWon = (voter.vote == VoteOption.AGAINST);
        } else {
            // Tie - everyone gets stake back
            voterWon = true;
        }

        uint256 payout;
        if (voterWon) {
            // Winners share the pot proportionally to their stake
            uint256 totalWinningStake = dispute.totalStakeFor > dispute.totalStakeAgainst
                ? dispute.totalStakeFor
                : dispute.totalStakeAgainst;
            
            uint256 totalPot = dispute.totalStakeFor + dispute.totalStakeAgainst;
            uint256 protocolFee = (totalPot * protocolFeePercentage) / 100;
            
            // Proportional share
            payout = voter.stakeAmount + ((totalPot - protocolFee - dispute.stakeAmount) * voter.stakeAmount) / totalWinningStake;
        } else {
            // Losers lose SLASH_PERCENTAGE of their stake
            uint256 slashed = (voter.stakeAmount * SLASH_PERCENTAGE) / 100;
            payout = voter.stakeAmount - slashed;
            
            emit StakeSlashed(_disputeId, msg.sender, slashed);
        }

        // Transfer payout
        require(stakingToken.transfer(msg.sender, payout), "Payout transfer failed");

        emit StakeClaimed(_disputeId, msg.sender, payout, voterWon);
    }

    /**
     * @notice Cancel a dispute (only dispute raiser can cancel if no votes)
     * @param _disputeId Dispute identifier
     */
    function cancelDispute(bytes32 _disputeId) external disputeActive(_disputeId) {
        Dispute storage dispute = disputes[_disputeId];

        require(msg.sender == dispute.raisedBy, "Not the dispute raiser");
        require(dispute.totalVotesFor + dispute.totalVotesAgainst == 0, "Has votes");

        dispute.status = DisputeStatus.CANCELLED;
        dispute.resolved = true;

        // Return stake
        require(stakingToken.transfer(msg.sender, dispute.stakeAmount), "Stake return failed");
    }

    /**
     * @notice Get dispute details
     * @param _disputeId Dispute identifier
     * @return Dispute struct
     */
    function getDispute(bytes32 _disputeId) external view disputeExists(_disputeId) returns (Dispute memory) {
        return disputes[_disputeId];
    }

    /**
     * @notice Get voter info
     * @param _disputeId Dispute identifier
     * @param _voter Voter address
     * @return Voter struct
     */
    function getVoter(bytes32 _disputeId, address _voter) external view disputeExists(_disputeId) returns (Voter memory) {
        return voters[_disputeId][_voter];
    }

    /**
     * @notice Get all voters for a dispute
     * @param _disputeId Dispute identifier
     * @return Array of voter addresses
     */
    function getDisputeVoters(bytes32 _disputeId) external view disputeExists(_disputeId) returns (address[] memory) {
        return disputeVoters[_disputeId];
    }

    /**
     * @notice Check if minimum voters have participated
     * @param _disputeId Dispute identifier
     * @return Boolean indicating if minimum reached
     */
    function hasMinimumVoters(bytes32 _disputeId) external view disputeExists(_disputeId) returns (bool) {
        Dispute memory dispute = disputes[_disputeId];
        return (dispute.totalVotesFor + dispute.totalVotesAgainst) >= MIN_VOTERS;
    }

    /**
     * @notice Update protocol fee
     * @param _newFee New fee percentage
     */
    function setProtocolFee(uint256 _newFee) external onlyOwner {
        require(_newFee <= 20, "Fee too high");
        protocolFeePercentage = _newFee;
    }

    /**
     * @notice Withdraw protocol fees (owner only)
     * @param _amount Amount to withdraw
     */
    function withdrawProtocolFees(uint256 _amount) external onlyOwner {
        require(stakingToken.transfer(msg.sender, _amount), "Withdrawal failed");
    }
}
