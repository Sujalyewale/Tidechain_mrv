// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract CreditTokenMock {
    string public lastIssuedProjectId;
    string public lastIssuedCID;
    address public lastIssuedTo;
    uint256 public lastIssuedAmount;

    function issueCredits(string calldata projectId, uint256 amount, address to, string calldata CID) external {
        lastIssuedProjectId = projectId;
        lastIssuedCID = CID;
        lastIssuedTo = to;
        lastIssuedAmount = amount;
    }
}
