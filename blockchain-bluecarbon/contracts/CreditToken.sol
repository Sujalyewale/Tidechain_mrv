// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/token/ERC20/extensions/ERC20Burnable.sol";

/**
 * @title CreditToken
 * @dev ERC20 token for carbon credits with role-based access control
 */
contract CreditToken is ERC20, AccessControl, ERC20Burnable {
    bytes32 public constant MINTER_ROLE = keccak256("MINTER_ROLE");
    bytes32 public constant BURNER_ROLE = keccak256("BURNER_ROLE");

    // Events for credit lifecycle
    event CreditsIssued(
        address indexed to,
        uint256 amount,
        string indexed projectId,
        string ipfsCID
    );
    
    event CreditsRetired(
        address indexed from,
        uint256 amount,
        string reasonCID
    );

    constructor(
        string memory name,
        string memory symbol,
        address admin
    ) ERC20(name, symbol) {
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
    }

    /**
     * @dev Issue new carbon credits to an address
     * @param to Address to receive credits
     * @param amount Amount of credits to mint
     * @param projectId Project identifier
     * @param ipfsCID IPFS hash of verification evidence
     */
    function issueCredits(
        address to,
        uint256 amount,
        string calldata projectId,
        string calldata ipfsCID
    ) external onlyRole(MINTER_ROLE) {
        _mint(to, amount);
        emit CreditsIssued(to, amount, projectId, ipfsCID);
    }

    /**
     * @dev Retire (burn) carbon credits
     * @param amount Amount of credits to retire
     * @param reasonCID IPFS hash explaining retirement reason
     */
    function retireCredits(
        uint256 amount,
        string calldata reasonCID
    ) external {
        _burn(msg.sender, amount);
        emit CreditsRetired(msg.sender, amount, reasonCID);
    }

    /**
     * @dev Administrative burn function
     * @param from Address to burn from
     * @param amount Amount to burn
     */
    function adminBurn(
        address from,
        uint256 amount
    ) external onlyRole(BURNER_ROLE) {
        _burn(from, amount);
    }

    /**
     * @dev Override required by AccessControl
     */
   function supportsInterface(bytes4 interfaceId)
    public
    view
    override(AccessControl)returns (bool)
{
    return super.supportsInterface(interfaceId);
}

}
