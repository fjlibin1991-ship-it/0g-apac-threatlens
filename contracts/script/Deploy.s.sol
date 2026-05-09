// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "forge-std/Script.sol";
import "../src/ThreatRegistry.sol";
import "../src/Reputation.sol";
import "../src/DisputeResolver.sol";

/**
 * @title Deploy Script for ThreatLens Contracts
 * @notice Deploys ThreatRegistry, Reputation, and DisputeResolver to testnet
 */
contract DeployScript is Script {
    function run() external {
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");
        address deployer = vm.addr(deployerPrivateKey);

        vm.startBroadcast(deployerPrivateKey);

        // 1. Deploy ThreatRegistry
        ThreatRegistry threatRegistry = new ThreatRegistry(deployer);
        console.log("ThreatRegistry deployed at:", address(threatRegistry));

        // 2. Deploy Reputation
        Reputation reputation = new Reputation(deployer);
        console.log("Reputation deployed at:", address(reputation));

        // 3. Deploy DisputeResolver (staking token set via setter post-deployment)
        DisputeResolver disputeResolver = new DisputeResolver(deployer);
        console.log("DisputeResolver deployed at:", address(disputeResolver));

        vm.stopBroadcast();

        console.log("");
        console.log("=== Deployment Summary ===");
        console.log("ThreatRegistry:", address(threatRegistry));
        console.log("Reputation:", address(reputation));
        console.log("DisputeResolver:", address(disputeResolver));
        console.log("===========================");
        console.log("");
        console.log("Note: Call DisputeResolver.setStakingToken() with your token address after deployment");
    }
}
