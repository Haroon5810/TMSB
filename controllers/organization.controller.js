import { success } from "zod";
import Organization from "../models/organization.model.js";
import User from "../models/user.model.js";

export const addMember = async (req, res) => {
  const { email, role } = req.body;
  const user = req.user;

  try {
    // Check if user exists and already in this organization in ONE query
    const organizatin = await User.findOne({
      _id: user.id,
    });
    const organizationId = organizatin.organizationId;
    if (!organizationId) {
      return res.status(400).json({
        success: false,
        message: "Organization account not found for this user",
      });
    }

    // Check if user exists and already in this organization in ONE query
    const member = await User.findOne({
      email,
      "organizations.organization": organizationId,
    });

    if (member) {
      return res.status(400).json({
        success: false,
        message: "User is already a member of this organization",
      });
    }

    // Find the user by email without org membership restriction
    const userToAdd = await User.findOne({ email });
    if (!userToAdd) {
      return res.status(400).json({
        success: false,
        message: "User doesn't exist or email is incorrect",
      });
    }

    // Add the organization membership
    userToAdd.organizations.push({
      organization: organizationId,
      role: role || "intern",
    });

    await userToAdd.save();
    // Add the user to organization's members array
    await Organization.findByIdAndUpdate(
      organizationId,
      {
        $push: {
          members: {
            userid: userToAdd._id,
            role: role || "intern",
          },
        },
      },
      { new: true }
    );

    return res.status(200).json({
      success: true,
      message: "Member added successfully",
    });
  } catch (error) {
    console.error("Error adding member:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};
export const editMember = async (req, res) => {
  const { role, memberId } = req.body;
  const { id } = req.params; // organization id
  const user = req.user;

  try {
    // Check if requesting user belongs to an org
    const organizationOwner = await User.findById(user.id);
    const organizationId = organizationOwner.organizationId;

    if (!organizationId) {
      return res.status(400).json({
        success: false,
        message: "Organization account not found for this user",
      });
    }

    // Update role inside Organization's members array
    const updatedOrg = await Organization.findOneAndUpdate(
      { _id: id, "members.userid": memberId },
      { $set: { "members.$.role": role } },
      { new: true }
    );

    if (!updatedOrg) {
      return res.status(404).json({
        success: false,
        message: "Member not found in this organization",
      });
    }

    // Update role inside User's organizations array
    await User.findOneAndUpdate(
      { _id: memberId, "organizations.organization": id },
      { $set: { "organizations.$.role": role } },
      { new: true }
    );

    return res.status(200).json({
      success: true,
      message: "Member role updated successfully",
    });
  } catch (error) {
    console.error("Error editing member:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};
export const deleteMember = async (req, res) => {
  const { memberId } = req.body; // userId of member
  const { id } = req.params; // organizationId
  const user = req.user;

  try {
    // Verify requesting user belongs to an organization
    const organizationOwner = await User.findById(user.id);
    const organizationId = organizationOwner.organizationId;

    if (!organizationId) {
      return res.status(400).json({
        success: false,
        message: "Organization account not found for this user",
      });
    }

    // Remove member from Organization's members array
    const updatedOrg = await Organization.findByIdAndUpdate(
      id,
      { $pull: { members: { userid: memberId } } },
      { new: true }
    );

    if (!updatedOrg) {
      return res.status(404).json({
        success: false,
        message: "Organization not found or member not part of it",
      });
    }

    // Remove organization reference from User's organizations array
    await User.findByIdAndUpdate(
      memberId,
      { $pull: { organizations: { organization: id } } },
      { new: true }
    );

    return res.status(200).json({
      success: true,
      message: "Member deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting member:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const organizationMembers = async (req, res) => {
  const { id } = req.params;
  console.log(id);
  try {
    const organization = await Organization.findOne({ _id: id }).populate(
      "members.userid",
      "email profilePic firstName lastName username countryCode phoneNumber"
    );
    if (!organization) {
      return res
        .status(404)
        .json({ success: false, message: "Organization not found" });
    }
    // Add organizationID inside each member object
    const formattedMembers = organization.members.map((member) => ({
      _id: member._id,
      role: member.role,
      userid: member.userid,
      organizationID: organization._id,
    }));

    return res.status(200).json({
      success: true,
      Members: formattedMembers,
      totalMembers: formattedMembers.length,
    });
  } catch (error) {
    console.error("Error fetching organization members:", error); // Debugging line
    return res
      .status(500)
      .json({ success: false, message: "internal Server Erorr" });
  }
};
